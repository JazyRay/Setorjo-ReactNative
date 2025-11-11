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

const HistoryPoint = ({navigation}) => {
  const [exchanges, setExchanges] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [availablePoin, setAvailablePoin] = useState(0);

  const fetchPointExchanges = useCallback(async () => {
    try {
      const [exchangesResponse, profileResponse] = await Promise.all([
        apiClient.get('/api/nasabah/point-exchanges/'),
        apiClient.get('/api/profile/'),
      ]);

      setExchanges(exchangesResponse.data);
      setAvailablePoin(profileResponse.data.available_poin);
      setError(null);
    } catch (err) {
      console.error('Error fetching point exchanges:', err);
      if (err.response?.status === 401) {
        await AsyncStorage.removeItem('userToken');
        navigation.navigate('Login');
      } else {
        setError('Gagal memuat riwayat penukaran poin');
      }
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', fetchPointExchanges);
    return unsubscribe;
  }, [fetchPointExchanges, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPointExchanges();
  };

  const renderStatusBadge = status => {
    let bgColor, iconName;
    switch (status) {
      case 'approved':
        bgColor = '#4CAF50';
        iconName = 'check-circle';
        break;
      case 'rejected':
        bgColor = '#F44336';
        iconName = 'close-circle';
        break;
      default:
        bgColor = '#FFC107';
        iconName = 'clock';
    }

    return (
      <View style={[styles.statusBadge, {backgroundColor: bgColor}]}>
        <Icon
          name={iconName}
          size={14}
          color="#fff"
          style={styles.statusIcon}
        />
        <Text style={styles.statusText}>
          {status === 'approved'
            ? 'Disetujui'
            : status === 'rejected'
            ? 'Ditolak'
            : 'Menunggu'}
        </Text>
      </View>
    );
  };

  const renderItem = ({item}) => (
    <View style={styles.exchangeCard}>
      <View style={styles.exchangeHeader}>
        <Text style={styles.exchangeDate}>
          {moment(item.created_at).format('DD MMM YYYY, HH:mm')}
        </Text>
        {renderStatusBadge(item.status)}
      </View>

      <View style={styles.exchangeDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Jumlah Poin:</Text>
          <Text style={styles.pointsText}>-{item.jumlah_poin} poin</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status:</Text>
          <Text style={styles.detailValue}>{item.status_label}</Text>
        </View>

        {item.updated_at && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Tanggal Update:</Text>
            <Text style={styles.detailValue}>
              {moment(item.updated_at).format('DD MMM YYYY, HH:mm')}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat riwayat penukaran...</Text>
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
          onPress={fetchPointExchanges}>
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
        <Text style={styles.headerTitle}>Riwayat Penukaran Poin</Text>
      </LinearGradient>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Icon name="star" size={24} color="#f39c12" />
          <Text style={styles.summaryLabel}>Poin Tersedia</Text>
          <Text style={styles.summaryValue}>{availablePoin} poin</Text>
        </View>
      </View>

      <FlatList
        data={exchanges}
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
            <Icon name="history" size={50} color="#95a5a6" />
            <Text style={styles.emptyText}>
              Belum ada riwayat penukaran poin
            </Text>
            <TouchableOpacity
              style={styles.exchangeButton}
              onPress={() => navigation.navigate('Exchange')}>
              <Text style={styles.exchangeButtonText}>Tukar Poin Sekarang</Text>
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
    justifyContent: 'center',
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
  exchangeCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
  },
  exchangeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 10,
  },
  exchangeDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  statusIcon: {
    marginRight: 5,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  exchangeDetails: {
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
    color: '#e74c3c',
  },
  exchangeButton: {
    backgroundColor: '#3F7D58',
    padding: 15,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  exchangeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default HistoryPoint;
