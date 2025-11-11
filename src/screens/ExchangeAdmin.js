import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  StatusBar,
  RefreshControl,
  TextInput,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const ExchangeAdminScreen = () => {
  const navigation = useNavigation();
  const [nasabahList, setNasabahList] = useState([]);
  const [filteredNasabah, setFilteredNasabah] = useState([]);
  const [selectedNasabah, setSelectedNasabah] = useState(null);
  const [selectedPoints, setSelectedPoints] = useState(50000);
  const [isExchanging, setIsExchanging] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showNasabahList, setShowNasabahList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [insufficientPoints, setInsufficientPoints] = useState(false);

  const loadNasabah = async () => {
    try {
      setRefreshing(true);
      const response = await apiClient.get('/api/admin/nasabah/');

      if (response.data && Array.isArray(response.data)) {
        setNasabahList(response.data);
        setFilteredNasabah(response.data);
      } else {
        console.warn('Unexpected response format:', response.data);
        setNasabahList([]);
        setFilteredNasabah([]);
      }
    } catch (error) {
      console.error('Error loading nasabah:', error);
      Alert.alert('Error', 'Gagal memuat data nasabah');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadNasabah();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredNasabah(nasabahList);
    } else {
      const filtered = nasabahList.filter(nasabah =>
        nasabah.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        nasabah.no_hp?.includes(searchQuery) ||
        nasabah.nomor_rekening?.includes(searchQuery)
      );
      setFilteredNasabah(filtered);
    }
  }, [searchQuery, nasabahList]);

  useEffect(() => {
    if (selectedNasabah) {
      setInsufficientPoints(selectedPoints > selectedNasabah.poin);
    }
  }, [selectedPoints, selectedNasabah]);

  const handleSelectNasabah = (nasabah) => {
    setSelectedNasabah(nasabah);
    setShowNasabahList(false);
    setSearchQuery('');
    setInsufficientPoints(selectedPoints > nasabah.poin);
  };

  const confirmExchange = () => {
    Alert.alert(
      'Konfirmasi',
      `Apakah Anda yakin ingin menukarkan ${selectedPoints.toLocaleString()} poin untuk nasabah ${selectedNasabah.nama}?`,
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Ya',
          onPress: handleExchangePoints,
        },
      ]
    );
  };

  const handleExchangePoints = async () => {
    setIsExchanging(true);
    try {
      const response = await apiClient.post('/api/admin/exchange-points/', {
        nasabah: selectedNasabah.id,
        jumlah_poin: selectedPoints,
      });

      if (response.status === 201) {
        Alert.alert(
          'Berhasil',
          'Penukaran poin berhasil!\n\n' +
          `Nasabah: ${response.data.nasabah_name}\n` +
          `Poin dikurangi: ${selectedPoints.toLocaleString()}\n` +
          `Poin sekarang: ${response.data.poin_sesudah.toLocaleString()}`
        );
        loadNasabah();
        setSelectedNasabah(null);
      }
    } catch (error) {
      console.error('Exchange error:', error);
      let errorMessage = 'Gagal melakukan penukaran poin';

      if (error.response) {
        if (error.response.status === 403) {
          errorMessage = 'Anda tidak memiliki izin untuk aksi ini';
        } else if (error.response.data?.error) {
          errorMessage = error.response.data.error;
        }
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setIsExchanging(false);
    }
  };

  if (loading && nasabahList.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat data nasabah...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2c3e50" />

      {/* Modern Header with Shadow */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={['#3F7D58', '#2A5C40']}
          style={styles.headerGradient}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Penukaran Poin</Text>
          <View style={styles.headerRightPlaceholder} />
        </LinearGradient>
      </View>

      <View style={styles.content}>
        {/* Nasabah Selection */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Nasabah</Text>

          {selectedNasabah ? (
            <TouchableOpacity
              style={styles.selectedNasabahContainer}
              onPress={() => setShowNasabahList(!showNasabahList)}>
              <View style={styles.selectedNasabahInfo}>
                <Text style={styles.selectedNasabahName}>{selectedNasabah.nama}</Text>
                <Text style={styles.selectedNasabahPoints}>
                  {selectedNasabah.poin.toLocaleString()} poin
                </Text>
              </View>
              <Ionicons
                name={showNasabahList ? 'chevron-up' : 'chevron-down'}
                size={20}
                color="#3F7D58"
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.selectNasabahButton}
              onPress={() => setShowNasabahList(true)}>
              <Text style={styles.selectNasabahButtonText}>Pilih Nasabah</Text>
              <Ionicons name="chevron-down" size={20} color="#3F7D58" />
            </TouchableOpacity>
          )}

          {showNasabahList && (
            <View style={styles.nasabahListContainer}>
              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#95a5a6" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Cari nasabah..."
                  placeholderTextColor="#95a5a6"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoFocus={true}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    style={styles.clearSearchButton}
                    onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={20} color="#95a5a6" />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredNasabah}
                keyExtractor={item => item.id.toString()}
                renderItem={({item}) => (
                  <TouchableOpacity
                    style={[
                      styles.nasabahItem,
                      selectedNasabah?.id === item.id && styles.selectedNasabahItem,
                    ]}
                    onPress={() => handleSelectNasabah(item)}>
                    <View style={styles.nasabahInfo}>
                      <Text style={styles.nasabahName}>{item.nama}</Text>
                      <View style={styles.nasabahDetails}>
                        <Text style={styles.nasabahDetailText}>{item.no_hp || '-'}</Text>
                        <Text style={styles.nasabahDetailText}>{item.poin.toLocaleString()} poin</Text>
                      </View>
                    </View>
                    {selectedNasabah?.id === item.id && (
                      <Ionicons name="checkmark" size={20} color="#3F7D58" />
                    )}
                  </TouchableOpacity>
                )}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={loadNasabah}
                    colors={['#3F7D58']}
                  />
                }
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons name="people-outline" size={40} color="#95a5a6" />
                    <Text style={styles.emptyText}>
                      {searchQuery ? 'Nasabah tidak ditemukan' : 'Tidak ada data nasabah'}
                    </Text>
                  </View>
                }
                keyboardShouldPersistTaps="handled"
              />
            </View>
          )}
        </View>

        {/* Points Selection Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Jumlah Poin</Text>
          <View style={styles.pointsContainer}>
            {[50000, 100000, 200000].map((point) => (
              <TouchableOpacity
                key={point}
                style={[
                  styles.pointOption,
                  selectedPoints === point && styles.selectedPointOption,
                ]}
                onPress={() => setSelectedPoints(point)}>
                <Text style={[
                  styles.pointOptionText,
                  selectedPoints === point && styles.selectedPointOptionText,
                ]}>
                  {point.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Summary Card */}
        {selectedNasabah && (
          <View style={[styles.card, styles.summaryCard]}>
            <Text style={styles.cardTitle}>Ringkasan Penukaran</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Poin tersedia:</Text>
              <Text style={styles.summaryValue}>
                {selectedNasabah.poin.toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Poin dikurangi:</Text>
              <Text style={[styles.summaryValue, styles.poinDikurangi]}>
                {selectedPoints.toLocaleString()}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Sisa poin:</Text>
              <Text style={[
                styles.summaryValue,
                insufficientPoints ? styles.poinError : styles.sisaPoin,
              ]}>
                {(selectedNasabah.poin - selectedPoints).toLocaleString()}
              </Text>
            </View>
            {insufficientPoints && (
              <Text style={styles.errorText}>
                <Ionicons name="warning" size={14} color="#e74c3c" /> Poin tidak mencukupi
              </Text>
            )}
          </View>
        )}

        {/* Exchange Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (!selectedNasabah || insufficientPoints || isExchanging) && styles.disabledButton,
          ]}
          onPress={confirmExchange}
          disabled={!selectedNasabah || insufficientPoints || isExchanging}>
          {isExchanging ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <MaterialIcons name="swap-horiz" size={24} color="#fff" />
              <Text style={styles.submitButtonText}>Tukar Poin</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
  headerContainer: {
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 10,
  },
  headerGradient: {
    paddingTop: StatusBar.currentHeight + 10,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  selectNasabahButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
  },
  selectNasabahButtonText: {
    fontSize: 16,
    color: '#2c3e50',
  },
  selectedNasabahContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f0f9f0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3F7D58',
  },
  selectedNasabahInfo: {
    flex: 1,
  },
  selectedNasabahName: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '600',
  },
  selectedNasabahPoints: {
    fontSize: 14,
    color: '#3F7D58',
    marginTop: 4,
  },
  nasabahListContainer: {
    maxHeight: 300,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
    color: '#2c3e50',
  },
  clearSearchButton: {
    padding: 4,
    marginLeft: 8,
  },
  nasabahItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  selectedNasabahItem: {
    backgroundColor: '#f0f9f0',
  },
  nasabahInfo: {
    flex: 1,
  },
  nasabahName: {
    fontSize: 15,
    color: '#2c3e50',
    fontWeight: '500',
  },
  nasabahDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  nasabahDetailText: {
    fontSize: 13,
    color: '#7f8c8d',
  },
  emptyContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#95a5a6',
    marginTop: 8,
  },
  pointsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  pointOption: {
    width: '30%',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  selectedPointOption: {
    backgroundColor: '#3F7D58',
    elevation: 4,
  },
  pointOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  selectedPointOptionText: {
    color: '#fff',
  },
  summaryCard: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  summaryValue: {
    fontSize: 14,
    color: '#2c3e50',
    fontWeight: '500',
  },
  poinDikurangi: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  sisaPoin: {
    color: '#3F7D58',
    fontWeight: '600',
  },
  poinError: {
    color: '#e74c3c',
    fontWeight: '600',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 13,
    marginTop: 8,
    fontWeight: '500',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3F7D58',
    padding: 16,
    borderRadius: 10,
    elevation: 3,
    marginTop: 8,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  disabledButton: {
    opacity: 0.6,
    backgroundColor: '#95a5a6',
  },
});

export default ExchangeAdminScreen;
