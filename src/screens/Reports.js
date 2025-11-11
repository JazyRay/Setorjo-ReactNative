import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Alert,
  Modal,
  Platform,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import {Picker} from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import apiClient from '../api/client';
import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

const ReportsScreen = () => {
  const navigation = useNavigation();
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalWeight: 0,
    totalPoints: 0,
    totalTransactions: 0,
  });
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState(new Date());
  const [showCustomFilterModal, setShowCustomFilterModal] = useState(false);
  const [customFilterType, setCustomFilterType] = useState('day');
  const [datePickerMode, setDatePickerMode] = useState('date');

  const loadData = async () => {
    try {
      setRefreshing(true);
      const response = await apiClient.get('/api/admin/deposit-history/');

      if (response.data && Array.isArray(response.data)) {
        setDeposits(response.data);

        // Calculate stats
        const totalWeight = response.data.reduce(
          (sum, deposit) => sum + parseFloat(deposit.weight_kg || 0),
          0,
        );

        const totalPoints = response.data.reduce(
          (sum, deposit) => sum + parseInt(deposit.points_earned || 0, 10),
          0,
        );

        setStats({
          totalWeight: totalWeight,
          totalPoints: totalPoints,
          totalTransactions: response.data.length,
        });
      }
    } catch (error) {
      console.error('Error loading deposit history:', error);
      Alert.alert('Error', 'Gagal memuat data laporan');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filterDeposits = () => {
    const now = moment();
    let filtered = deposits;

    switch (selectedFilter) {
      case 'today':
        filtered = deposits.filter(deposit =>
          moment(deposit.created_at).isSame(now, 'day'),
        );
        break;
      case 'week':
        filtered = deposits.filter(deposit =>
          moment(deposit.created_at).isSame(now, 'week'),
        );
        break;
      case 'month':
        filtered = deposits.filter(deposit =>
          moment(deposit.created_at).isSame(now, 'month'),
        );
        break;
      case 'year':
        filtered = deposits.filter(deposit =>
          moment(deposit.created_at).isSame(now, 'year'),
        );
        break;
      case 'custom':
        if (customFilterType === 'day') {
          filtered = deposits.filter(deposit =>
            moment(deposit.created_at).isSame(moment(customDate), 'day'),
          );
        } else if (customFilterType === 'month') {
          filtered = deposits.filter(deposit =>
            moment(deposit.created_at).isSame(moment(customDate), 'month'),
          );
        } else {
          filtered = deposits.filter(deposit =>
            moment(deposit.created_at).isSame(moment(customDate), 'year'),
          );
        }
        break;
      default:
        // 'all' - no filter
        break;
    }

    return filtered;
  };

  const handleDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || customDate;

    // Untuk Android, tutup picker setelah memilih
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    setCustomDate(currentDate);

    // Close the modal after selecting date
    setShowCustomFilterModal(false);
  };

  const openDatePicker = type => {
    setCustomFilterType(type);
    setDatePickerMode('date');
    setShowDatePicker(true);
  };

  const renderFilterButton = (label, value) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === value && styles.selectedFilterButton,
      ]}
      onPress={() => {
        setSelectedFilter(value);
        if (value === 'custom') {
          setShowCustomFilterModal(true);
        }
      }}>
      <Text
        style={[
          styles.filterButtonText,
          selectedFilter === value && styles.selectedFilterButtonText,
        ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderItem = ({item}) => (
    <View style={styles.depositItem}>
      <View style={styles.depositInfo}>
        <Text style={styles.depositNasabah}>{item.nasabah_name}</Text>
        <View style={styles.depositDetails}>
          <Text style={styles.depositType}>{item.waste_type}</Text>
          <Text style={styles.depositWeight}>{item.weight_kg} kg</Text>
        </View>
        <Text style={styles.depositDate}>
          {moment(item.created_at).format('DD MMM YYYY, HH:mm')}
        </Text>
      </View>
      <View style={styles.depositPointsContainer}>
        <Text style={styles.depositPoints}>+{item.points_earned}</Text>
      </View>
    </View>
  );

  if (loading && deposits.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat laporan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2c3e50" />

      {/* Header */}
      <LinearGradient
        colors={['#3F7D58', '#2A5C40']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Laporan Setoran</Text>
        <View style={styles.headerRightPlaceholder} />
      </LinearGradient>

      {/* Stats Summary */}
      <View style={styles.summaryContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.totalWeight.toFixed(2)}</Text>
          <Text style={styles.statLabel}>Total Berat (kg)</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {stats.totalPoints.toLocaleString()}
          </Text>
          <Text style={styles.statLabel}>Total Poin</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.totalTransactions}</Text>
          <Text style={styles.statLabel}>Transaksi</Text>
        </View>
      </View>

      {/* Filter Options - Horizontal Scroll */}
      <View style={styles.filterWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
          style={styles.filterScrollView}>
          {renderFilterButton('Semua', 'all')}
          {renderFilterButton('Hari Ini', 'today')}
          {renderFilterButton('Minggu Ini', 'week')}
          {renderFilterButton('Bulan Ini', 'month')}
          {renderFilterButton('Tahun Ini', 'year')}
          {renderFilterButton('Custom', 'custom')}
        </ScrollView>
      </View>

      {/* Custom Date Info */}
      {selectedFilter === 'custom' && (
        <View style={styles.customDateInfo}>
          <Text style={styles.customDateText}>
            {customFilterType === 'day' &&
              moment(customDate).format('DD MMMM YYYY')}
            {customFilterType === 'month' &&
              moment(customDate).format('MMMM YYYY')}
            {customFilterType === 'year' && moment(customDate).format('YYYY')}
          </Text>
          <TouchableOpacity
            onPress={() => setShowCustomFilterModal(true)}
            style={styles.editDateButton}>
            <Text style={styles.editDateButtonText}>Ubah</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Deposit List */}
      <FlatList
        data={filterDeposits()}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={loadData}
            colors={['#3F7D58']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="history" size={40} color="#95a5a6" />
            <Text style={styles.emptyText}>
              Tidak ada data setoran{' '}
              {selectedFilter !== 'all' && 'pada periode ini'}
            </Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Custom Filter Modal - Simplified */}
      <Modal
        visible={showCustomFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCustomFilterModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Filter Custom</Text>

            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={customFilterType}
                onValueChange={itemValue => setCustomFilterType(itemValue)}
                style={styles.picker}>
                <Picker.Item label="Hari Tertentu" value="day" />
                <Picker.Item label="Bulan Tertentu" value="month" />
                <Picker.Item label="Tahun Tertentu" value="year" />
              </Picker>
            </View>

            <TouchableOpacity
              onPress={() => openDatePicker(customFilterType)}
              style={styles.datePickerButton}>
              <Text style={styles.datePickerButtonText}>
                Pilih{' '}
                {customFilterType === 'day'
                  ? 'Tanggal'
                  : customFilterType === 'month'
                  ? 'Bulan'
                  : 'Tahun'}
              </Text>
              <Ionicons name="calendar" size={20} color="#3F7D58" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={customDate}
          mode={datePickerMode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#7f8c8d',
  },
  header: {
    paddingTop: StatusBar.currentHeight + 10,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 5,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    flex: 1,
  },
  headerRightPlaceholder: {
    width: 34,
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statCard: {
    alignItems: 'center',
    width: '30%',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3F7D58',
  },
  statLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 5,
    textAlign: 'center',
  },
  filterWrapper: {
    backgroundColor: '#fff',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterScrollView: {
    maxHeight: 50,
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    height: 36,
  },
  selectedFilterButton: {
    backgroundColor: '#3F7D58',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#2c3e50',
  },
  selectedFilterButtonText: {
    color: '#fff',
  },
  customDateInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#e8f5e9',
    marginHorizontal: 16,
    borderRadius: 8,
    marginTop: 12,
    marginBottom: 8,
  },
  customDateText: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
  editDateButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#3F7D58',
    borderRadius: 4,
  },
  editDateButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  listContent: {
    paddingBottom: 20,
  },
  depositItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  depositInfo: {
    flex: 1,
  },
  depositNasabah: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  depositDetails: {
    flexDirection: 'row',
    marginTop: 4,
  },
  depositType: {
    fontSize: 14,
    color: '#3F7D58',
    fontWeight: '500',
  },
  depositWeight: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 8,
  },
  depositDate: {
    fontSize: 12,
    color: '#95a5a6',
    marginTop: 4,
  },
  depositPointsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 10,
  },
  depositPoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3F7D58',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#95a5a6',
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '80%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 20,
    textAlign: 'center',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    marginBottom: 15,
  },
  picker: {
    width: '100%',
  },
  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 5,
  },
  datePickerButtonText: {
    fontSize: 16,
    color: '#2c3e50',
    marginRight: 8,
  },
});

export default ReportsScreen;
