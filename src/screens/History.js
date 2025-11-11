import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import moment from 'moment';
import apiClient from '../api/client';

const HistoryScreen = () => {
  const navigation = useNavigation();
  const [deposits, setDeposits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDepositHistory = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Coba endpoint yang berbeda untuk kompatibilitas
      const endpointsToTry = [
        '/api/admin/deposit-history',
        '/api/admin/deposit_history',
        '/api/admin/deposits',
      ];

      let lastError = null;

      for (const endpoint of endpointsToTry) {
        try {
          const response = await apiClient.get(endpoint);

          // Validasi response
          if (!response.data) {
            throw new Error('Response data kosong');
          }

          // Format data dengan fallback untuk setiap field
          const formattedDeposits = (
            Array.isArray(response.data) ? response.data : [response.data]
          ).map(deposit => ({
            id: deposit.id || Math.random().toString(36).substr(2, 9),
            nasabah_name:
              deposit.nasabah_name ||
              deposit.nasabah?.profile?.nama ||
              deposit.user?.name ||
              'Nasabah Tidak Dikenal',
            waste_type:
              deposit.waste_type ||
              deposit.waste_type?.name ||
              'Jenis Sampah Tidak Dikenal',
            weight_kg: deposit.is_ecobrick
              ? (parseFloat(deposit.weight_kg) / 0.5).toFixed(0) // Konversi ke jumlah botol
              : parseFloat(deposit.weight_kg).toFixed(2),
            points_earned: deposit.points_earned || 0,
            is_ecobrick: deposit.is_ecobrick || false,
            created_at: deposit.created_at || new Date().toISOString(),
            admin_name:
              deposit.admin_name || deposit.admin?.profile?.nama || 'Admin',
          }));

          setDeposits(formattedDeposits);
          return; // Berhasil, keluar dari loop
        } catch (err) {
          lastError = err;
          console.warn(`Endpoint ${endpoint} gagal, mencoba endpoint lain...`);
          continue; // Coba endpoint berikutnya
        }
      }

      throw lastError || new Error('Semua endpoint gagal');
    } catch (err) {
      console.error('Error fetching deposit history:', err);
      let errorMessage = 'Gagal memuat riwayat penyetoran';

      if (err.response) {
        // Error dari Axios
        if (err.response.status === 401) {
          errorMessage = 'Anda perlu login ulang';
        } else if (err.response.data?.detail) {
          errorMessage = err.response.data.detail;
        } else if (err.response.data?.error) {
          errorMessage = err.response.data.error;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchDepositHistory);
    return unsubscribe;
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDepositHistory();
  };

  if (isLoading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat riwayat penyetoran...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Icon name="alert-circle-outline" size={50} color="#e74c3c" />
        <Text style={styles.errorText}>{error}</Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={fetchDepositHistory}>
          <Text style={styles.retryButtonText}>
            <Icon name="reload" size={16} color="#fff" /> Coba Lagi
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.contactSupportButton}
          onPress={() => navigation.navigate('Help')}>
          <Text style={styles.contactSupportText}>
            <Icon name="help-circle" size={16} color="#3F7D58" /> Bantuan
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#3F7D58', '#16610E']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Riwayat Penyetoran</Text>
        <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
          <Icon name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3F7D58']}
            tintColor="#3F7D58"
          />
        }>
        {deposits.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="database-remove-outline" size={60} color="#95a5a6" />
            <Text style={styles.emptyText}>Belum ada riwayat penyetoran</Text>
            <TouchableOpacity
              style={styles.refreshButtonSmall}
              onPress={onRefresh}>
              <Text style={styles.refreshButtonText}>
                <Icon name="refresh" size={16} color="#3F7D58" /> Refresh
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          deposits.map(deposit => (
            <View key={deposit.id} style={styles.depositCard}>
              <View style={styles.depositHeader}>
                <View style={styles.userInfo}>
                  <Text style={styles.nasabahName}>{deposit.nasabah_name}</Text>
                  <Text style={styles.adminText}>
                    Diproses oleh: {deposit.admin_name}
                  </Text>
                </View>
                <Text style={styles.dateText}>
                  {moment(deposit.created_at).format('DD MMM YYYY, HH:mm')}
                </Text>
              </View>

              <View style={styles.depositDetails}>
                <View style={styles.detailRow}>
                  <View style={styles.detailLabelContainer}>
                    <Text style={styles.detailLabel}>Jenis Sampah:</Text>
                    {deposit.is_ecobrick && (
                      <Icon
                        name="bottle-wine"
                        size={18}
                        color="#16610E"
                        style={styles.ecobrickIcon}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.detailValue,
                      deposit.is_ecobrick && styles.ecobrickText,
                    ]}>
                    {deposit.waste_type}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>
                    {deposit.is_ecobrick ? 'Jumlah Botol:' : 'Berat:'}
                  </Text>
                  <Text style={styles.detailValue}>
                    {deposit.is_ecobrick
                      ? `${deposit.weight_kg} botol`
                      : `${deposit.weight_kg} kg`}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Poin Didapat:</Text>
                  <View style={styles.pointsContainer}>
                    <Icon name="star-circle" size={18} color="#F1C40F" />
                    <Text style={styles.pointsText}>
                      +{deposit.points_earned} poin
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    marginRight: 15,
  },
  refreshButton: {
    marginLeft: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  contentContainer: {
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#7f8c8d',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#e74c3c',
    marginVertical: 20,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#95a5a6',
    marginTop: 15,
    marginBottom: 25,
    textAlign: 'center',
  },
  depositCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    margin: 15,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  depositHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  userInfo: {
    flex: 1,
  },
  nasabahName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  adminText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  dateText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 10,
  },
  depositDetails: {
    marginTop: 5,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  ecobrickText: {
    color: '#16610E',
    fontWeight: 'bold',
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pointsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#27ae60',
    marginLeft: 5,
  },
  ecobrickIcon: {
    marginLeft: 5,
  },
  retryButton: {
    padding: 15,
    backgroundColor: '#3F7D58',
    borderRadius: 10,
    alignItems: 'center',
    minWidth: 150,
    marginBottom: 10,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  contactSupportButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3F7D58',
  },
  contactSupportText: {
    color: '#3F7D58',
    fontWeight: 'bold',
  },
  refreshButtonSmall: {
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#3F7D58',
    fontWeight: 'bold',
  },
});

export default HistoryScreen;
