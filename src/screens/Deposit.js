import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  FlatList,
  Modal,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const DepositScreen = () => {
  const navigation = useNavigation();
  const [nasabahList, setNasabahList] = useState([]);
  const [filteredNasabah, setFilteredNasabah] = useState([]);
  const [wasteTypes, setWasteTypes] = useState([]);
  const [selectedNasabah, setSelectedNasabah] = useState(null);
  const [wasteItems, setWasteItems] = useState([]);
  const [currentWasteType, setCurrentWasteType] = useState(null);
  const [currentWeight, setCurrentWeight] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNasabahModal, setShowNasabahModal] = useState(false);
  const [showWasteModal, setShowWasteModal] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [nasabahResponse, wasteResponse] = await Promise.all([
          apiClient.get('/api/admin/nasabah/'),
          apiClient.get('/api/admin/waste-types/'),
        ]);

        const formattedNasabah = nasabahResponse.data.map(item => ({
          id: item.user ? item.user.id : item.id,
          nama: item.nama,
          nomor_rekening: item.nomor_rekening,
        }));

        setNasabahList(formattedNasabah);
        setFilteredNasabah(formattedNasabah);
        setWasteTypes(wasteResponse.data);
      } catch (error) {
        console.error('Error loading data:', error);
        Alert.alert(
          'Error',
          error.response?.data?.error || 'Gagal memuat data',
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = nasabahList.filter(
        nasabah =>
          nasabah?.nama?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          nasabah?.nomor_rekening
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase()),
      );
      setFilteredNasabah(filtered);
    } else {
      setFilteredNasabah(nasabahList);
    }
  }, [searchQuery, nasabahList]);

  const handleAddWasteItem = () => {
    if (!currentWasteType || !currentWeight) {
      Alert.alert(
        'Error',
        'Harap pilih jenis sampah dan masukkan berat/jumlah',
      );
      return;
    }

    const isEcobrick = currentWasteType.name === 'Botol Ecobrick';
    const numericValue = parseFloat(currentWeight);

    if (isNaN(numericValue)) {
      Alert.alert('Error', 'Harap masukkan angka yang valid');
      return;
    }

    if (isEcobrick) {
      if (!Number.isInteger(numericValue)) {
        Alert.alert('Error', 'Jumlah botol harus bilangan bulat');
        return;
      }
      if (numericValue <= 0) {
        Alert.alert('Error', 'Jumlah botol harus lebih dari 0');
        return;
      }
    } else {
      if (numericValue <= 0) {
        Alert.alert('Error', 'Berat harus lebih dari 0');
        return;
      }
    }

    const newItem = {
      id: Date.now().toString(),
      wasteType: currentWasteType,
      weight: isEcobrick ? numericValue * 0.5 : numericValue,
      quantity: isEcobrick ? numericValue : null,
      points: isEcobrick
        ? numericValue * 4000 // 4000 poin per botol
        : Math.round(numericValue * currentWasteType.point_rate),
      isEcobrick: isEcobrick,
    };

    setWasteItems([...wasteItems, newItem]);
    setCurrentWasteType(null);
    setCurrentWeight('');
    setShowWasteModal(false);
  };

  const removeWasteItem = id => {
    setWasteItems(wasteItems.filter(item => item.id !== id));
  };

  const handleSubmit = async () => {
    if (!selectedNasabah) {
      Alert.alert('Error', 'Harap pilih nasabah');
      return;
    }

    if (wasteItems.length === 0) {
      Alert.alert('Error', 'Harap tambahkan minimal 1 jenis sampah');
      return;
    }

    setIsSubmitting(true);

    try {
      const depositPromises = wasteItems.map(item => {
        const payload = {
          nasabah: Number(selectedNasabah.id),
          waste_type_id: Number(item.wasteType.id),
          weight_kg: item.weight.toString(), // Kirim sebagai string untuk presisi
          is_ecobrick: item.isEcobrick,
        };

        return apiClient.post('/api/admin/deposit/', payload);
      });

      await Promise.all(depositPromises);
      const totalPoints = wasteItems.reduce(
        (sum, item) => sum + item.points,
        0,
      );

      Alert.alert(
        'Berhasil',
        'Penyetoran berhasil!\n' +
          `Nasabah: ${selectedNasabah.nama}\n` +
          `Total poin ditambahkan: ${totalPoints}`,
        [{text: 'OK', onPress: () => navigation.navigate('Admin')}],
      );

      // Reset form setelah berhasil
      setSelectedNasabah(null);
      setWasteItems([]);
    } catch (error) {
      console.error('Deposit error:', error);
      let errorMessage = 'Gagal menyimpan penyetoran';

      if (error.response) {
        console.log('Error response data:', error.response.data);
        if (error.response.status === 400) {
          errorMessage = error.response.data?.error || 'Data tidak valid';
        } else if (error.response.status === 404) {
          errorMessage = 'Data nasabah atau jenis sampah tidak ditemukan';
        }
      } else if (error.message.includes('timeout')) {
        errorMessage = 'Timeout: Server tidak merespon';
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Koneksi jaringan bermasalah';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateTotalPoints = () => {
    return wasteItems.reduce((sum, item) => sum + item.points, 0);
  };

  const calculateTotalWeight = () => {
    return wasteItems.reduce((sum, item) => sum + item.weight, 0);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  if (nasabahList.length === 0 || wasteTypes.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Data tidak tersedia</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => navigation.replace('Deposit')}>
          <Text style={styles.retryButtonText}>Coba Lagi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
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
        <Text style={styles.headerTitle}>Penyetoran Sampah</Text>
      </LinearGradient>

      <View style={styles.formContainer}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <Icon name="account" size={20} color="#3F7D58" /> Pilih Nasabah
          </Text>
          <TouchableOpacity
            style={styles.searchInput}
            onPress={() => setShowNasabahModal(true)}>
            <Text
              style={
                selectedNasabah ? styles.selectedText : styles.placeholderText
              }>
              {selectedNasabah
                ? `${selectedNasabah.nama} (${selectedNasabah.nomor_rekening})`
                : 'Cari atau pilih nasabah...'}
            </Text>
            <Icon name="magnify" size={20} color="#7f8c8d" />
          </TouchableOpacity>
        </View>

        <View style={styles.inputContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.label}>
              <Icon name="recycle" size={20} color="#3F7D58" /> Jenis Sampah
            </Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowWasteModal(true)}>
              <Icon name="plus" size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          {wasteItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Belum ada sampah ditambahkan</Text>
            </View>
          ) : (
            <View style={styles.itemsContainer}>
              {wasteItems.map(item => (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemInfo}>
                    <Text
                      style={[
                        styles.itemName,
                        item.isEcobrick && styles.ecobrickText,
                      ]}>
                      {item.wasteType.name}
                    </Text>
                    <Text style={styles.itemDetail}>
                      {item.isEcobrick
                        ? `${item.quantity} botol (${item.weight} kg) × 4000 poin/botol`
                        : `${item.weight} kg × ${item.wasteType.point_rate} poin/kg`}
                    </Text>
                    <Text style={styles.itemPoints}>{item.points} poin</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeWasteItem(item.id)}>
                    <Icon name="close" size={20} color="#e74c3c" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {wasteItems.length > 0 && (
          <View style={styles.summaryContainer}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Berat:</Text>
              <Text style={styles.summaryValue}>
                {calculateTotalWeight().toFixed(3)} kg
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Poin:</Text>
              <Text style={styles.summaryPoints}>
                {calculateTotalPoints()} poin
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.submitButton,
            (!selectedNasabah || wasteItems.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={handleSubmit}
          disabled={
            !selectedNasabah || wasteItems.length === 0 || isSubmitting
          }>
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="content-save" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Simpan Penyetoran</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Modal Pilih Nasabah */}
      <Modal
        visible={showNasabahModal}
        animationType="slide"
        transparent={false}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Cari Nasabah</Text>
            <TouchableOpacity onPress={() => setShowNasabahModal(false)}>
              <Icon name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchBar}
              placeholder="Cari berdasarkan nama atau nomor rekening..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus={true}
            />
          </View>

          <FlatList
            data={filteredNasabah}
            keyExtractor={item => item.id.toString()}
            renderItem={({item}) => (
              <TouchableOpacity
                style={styles.nasabahItem}
                onPress={() => {
                  setSelectedNasabah(item);
                  setShowNasabahModal(false);
                  setSearchQuery('');
                }}>
                <View style={styles.nasabahInfo}>
                  <Text style={styles.nasabahName}>{item.nama}</Text>
                  <Text style={styles.nasabahAccount}>
                    {item.nomor_rekening}
                  </Text>
                </View>
                {selectedNasabah?.id === item.id && (
                  <Icon name="check" size={20} color="#27ae60" />
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyList}>
                <Text style={styles.emptyText}>Tidak ditemukan nasabah</Text>
              </View>
            }
          />
        </View>
      </Modal>

      {/* Modal Tambah Sampah */}
      <Modal visible={showWasteModal} animationType="slide" transparent={false}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Tambah Jenis Sampah</Text>
            <TouchableOpacity onPress={() => setShowWasteModal(false)}>
              <Icon name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalForm}>
            <View style={styles.modalInputContainer}>
              <Text style={styles.label}>Jenis Sampah</Text>
              <View style={styles.pickerContainer}>
                {wasteTypes.map(type => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.wasteTypeButton,
                      currentWasteType?.id === type.id &&
                        styles.selectedWasteType,
                      type.name === 'Botol Ecobrick' && styles.ecobrickButton,
                    ]}
                    onPress={() => {
                      setCurrentWasteType(type);
                      // Set default 1 botol jika ecobrick
                      if (type.name === 'Botol Ecobrick') {
                        setCurrentWeight('1');
                      } else {
                        setCurrentWeight('');
                      }
                    }}>
                    <Text
                      style={[
                        styles.wasteTypeText,
                        type.name === 'Botol Ecobrick' && styles.ecobrickText,
                      ]}>
                      {type.name === 'Botol Ecobrick'
                        ? `${type.name}\n(4000 poin/botol)`
                        : `${type.name}\n(${type.point_rate} poin/kg)`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalInputContainer}>
              <Text style={styles.label}>
                {currentWasteType?.name === 'Botol Ecobrick'
                  ? 'Jumlah Botol'
                  : 'Berat (kg)'}
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder={
                  currentWasteType?.name === 'Botol Ecobrick'
                    ? 'Masukkan jumlah botol'
                    : 'Masukkan berat dalam kg'
                }
                keyboardType="numeric"
                value={currentWeight}
                onChangeText={setCurrentWeight}
              />
              {currentWasteType?.name === 'Botol Ecobrick' && (
                <Text style={styles.hintText}>
                  1 botol = 0.5 kg (4000 poin)
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.addItemButton,
                (!currentWasteType || !currentWeight) && styles.disabledButton,
              ]}
              onPress={handleAddWasteItem}
              disabled={!currentWasteType || !currentWeight}>
              <Text style={styles.addItemButtonText}>Tambah Sampah</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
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
  },
  formContainer: {
    padding: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 8,
  },
  searchInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedText: {
    color: '#2c3e50',
  },
  placeholderText: {
    color: '#7f8c8d',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  addButton: {
    backgroundColor: '#3F7D58',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  emptyText: {
    color: '#7f8c8d',
    fontStyle: 'italic',
  },
  itemsContainer: {
    marginTop: 10,
  },
  itemCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  ecobrickText: {
    color: '#16610E',
    fontWeight: 'bold',
  },
  itemDetail: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 5,
  },
  itemPoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
    marginTop: 5,
  },
  removeButton: {
    padding: 5,
  },
  summaryContainer: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  summaryValue: {
    fontSize: 16,
    color: '#2c3e50',
  },
  summaryPoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#27ae60',
    padding: 15,
    borderRadius: 10,
    elevation: 3,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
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
  retryButton: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#3F7D58',
    borderRadius: 10,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#3F7D58',
    padding: 20,
    paddingTop: 50,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  searchContainer: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  searchBar: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 10,
  },
  nasabahItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  nasabahInfo: {
    flex: 1,
  },
  nasabahName: {
    fontSize: 16,
    color: '#2c3e50',
  },
  nasabahAccount: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 5,
  },
  emptyList: {
    padding: 20,
    alignItems: 'center',
  },
  modalForm: {
    padding: 20,
  },
  modalInputContainer: {
    marginBottom: 20,
  },
  pickerContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  wasteTypeButton: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    width: '48%',
  },
  selectedWasteType: {
    backgroundColor: '#e3f2fd',
    borderWidth: 1,
    borderColor: '#3F7D58',
  },
  ecobrickButton: {
    borderColor: '#16610E',
  },
  wasteTypeText: {
    color: '#2c3e50',
    textAlign: 'center',
    fontSize: 14,
  },
  modalInput: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  addItemButton: {
    backgroundColor: '#27ae60',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  addItemButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  hintText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 5,
    fontStyle: 'italic',
  },
});

export default DepositScreen;
