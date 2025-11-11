import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import moment from 'moment';
import 'moment/locale/id';
import apiClient from '../api/client';

moment.locale('id');

const HistoryNasabah = ({navigation}) => {
  const [deposits, setDeposits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [totalData, setTotalData] = useState({
    availablePoin: 0,
    totalPenyetoran: 0,
  });

  const fetchDepositHistory = useCallback(async () => {
    try {
      const response = await apiClient.get('/api/nasabah/waste-deposits/');

      setDeposits(response.data.deposits);
      setTotalData({
        availablePoin: response.data.available_poin,
        totalPenyetoran: response.data.total_penyetoran,
      });
      setError(null);
    } catch (err) {
      console.error('Error fetching deposit history:', err);
      if (err.response?.status === 401) {
        await AsyncStorage.removeItem('userToken');
        navigation.navigate('Login');
      } else {
        setError('Gagal memuat riwayat penyetoran');
      }
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchDepositHistory);
    return unsubscribe;
  }, [fetchDepositHistory, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDepositHistory();
  };

  const renderItem = ({item}) => (
    <View style={styles.depositCard}>
      <View style={styles.depositHeader}>
        <Text style={styles.wasteType}>
          {item.waste_type}
          {item.is_ecobrick && (
            <Icon
              name="bottle-wine"
              size={16}
              color="#3F7D58"
              style={styles.ecobrickIcon}
            />
          )}
        </Text>
        <Text style={styles.dateText}>
          {moment(item.created_at).format('DD MMM YYYY, HH:mm')}
        </Text>
      </View>

      <View style={styles.depositDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>
            {item.is_ecobrick ? 'Jumlah Botol:' : 'Berat:'}
          </Text>
          <Text style={styles.detailValue}>
            {item.is_ecobrick
              ? `${item.weight_kg} botol`
              : `${item.weight_kg} kg`}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Poin Didapat:</Text>
          <Text style={styles.pointsText}>+{item.points_earned} poin</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Admin:</Text>
          <Text style={styles.detailValue}>{item.admin_name || 'System'}</Text>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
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
        <Icon name="alert-circle" size={40} color="#e74c3c" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={fetchDepositHistory}>
          <Text style={styles.retryButtonText}>Coba Lagi</Text>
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
        <Text style={styles.headerTitle}>Riwayat Penyetoran Saya</Text>
      </LinearGradient>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Icon name="scale-balance" size={24} color="#3F7D58" />
          <Text style={styles.summaryLabel}>Total Penyetoran</Text>
          <Text style={styles.summaryValue}>
            {parseFloat(totalData.totalPenyetoran).toFixed(2)} kg
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Icon name="star" size={24} color="#f39c12" />
          <Text style={styles.summaryLabel}>Poin Tersedia</Text>
          <Text style={styles.summaryValue}>
            {totalData.availablePoin} poin
          </Text>
        </View>
      </View>

      <FlatList
        data={deposits}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3F7D58']}
            tintColor="#3F7D58"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="database-remove" size={50} color="#95a5a6" />
            <Text style={styles.emptyText}>Belum ada riwayat penyetoran</Text>
            <TouchableOpacity
              style={styles.depositButton}
              onPress={() => navigation.navigate('Deposit')}>
              <Text style={styles.depositButtonText}>
                Setor Sampah Sekarang
              </Text>
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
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
    marginVertical: 15,
    textAlign: 'center',
  },
  retryButton: {
    padding: 15,
    backgroundColor: '#3F7D58',
    borderRadius: 10,
    width: '50%',
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    paddingBottom: 5,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    width: '48%',
    alignItems: 'center',
    elevation: 2,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginVertical: 5,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  listContent: {
    padding: 15,
    paddingTop: 5,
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
    marginTop: 10,
    marginBottom: 20,
    textAlign: 'center',
  },
  depositCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
  },
  depositHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  wasteType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  dateText: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  depositDetails: {
    marginTop: 5,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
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
  pointsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  ecobrickIcon: {
    marginLeft: 5,
  },
  depositButton: {
    backgroundColor: '#3F7D58',
    padding: 15,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  depositButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default HistoryNasabah;
