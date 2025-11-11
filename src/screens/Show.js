import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {useNavigation} from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const ShowScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [nasabahData, setNasabahData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedNasabah, setSelectedNasabah] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [editForm, setEditForm] = useState({
    nama: '',
    email: '',
    no_hp: '',
    alamat: '',
    nomor_rekening: '',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const navigation = useNavigation();

  const fetchNasabah = useCallback(async () => {
    try {
      setLoading(true);
      const {data} = await apiClient.get('/api/admin/nasabah/');
      setNasabahData(data);
      setFilteredData(data);
      setApiError(null);
    } catch (err) {
      console.error('Fetch error:', err);
      setApiError(err.message || 'Gagal memuat data');
      if (err.response?.status === 401) {
        await AsyncStorage.multiRemove(['userToken', 'userRole', 'userData']);
        navigation.navigate('Login');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [navigation]);

  const checkAuth = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (!token) {
        navigation.navigate('Login');
        return;
      }

      const profileResponse = await apiClient.get('/api/profile/');
      const profileData = profileResponse.data;

      if (profileData.role !== 'admin') {
        await AsyncStorage.multiRemove(['userToken', 'userRole', 'userData']);
        navigation.navigate('Login');
        return;
      }

      setAuthChecked(true);
      fetchNasabah();
    } catch (err) {
      console.error('Auth error:', err);
      if (err.response?.status === 401) {
        await AsyncStorage.multiRemove(['userToken', 'userRole', 'userData']);
        navigation.navigate('Login');
      } else {
        setApiError('Gagal memverifikasi autentikasi');
      }
    }
  }, [fetchNasabah, navigation]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    fetchNasabah();
  }, [fetchNasabah]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (searchQuery) {
      const filtered = nasabahData.filter(
        item =>
          (item.nama &&
            item.nama.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (item.no_hp && item.no_hp.includes(searchQuery)) ||
          (item.nomor_rekening && item.nomor_rekening.includes(searchQuery)),
      );
      setFilteredData(filtered);
    } else {
      setFilteredData(nasabahData);
    }
  }, [searchQuery, nasabahData]);

  const handleEdit = nasabah => {
    setSelectedNasabah(nasabah);
    setEditForm({
      nama: nasabah.nama || '',
      email: nasabah.email || '',
      no_hp: nasabah.no_hp || '',
      alamat: nasabah.alamat || '',
      nomor_rekening: nasabah.nomor_rekening || '',
    });
    setEditModalVisible(true);
  };

  const handleDelete = async nasabah => {
    Alert.alert(
      'Konfirmasi Hapus',
      `Apakah Anda yakin ingin menghapus nasabah ${nasabah.nama}?`,
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsProcessing(true);
              await apiClient.delete(
                `/api/admin/nasabah/${nasabah.id}/delete/`,
              );
              fetchNasabah();
              setModalVisible(false);
              Alert.alert('Sukses', 'Nasabah berhasil dihapus');
            } catch (error) {
              console.error('Delete error:', error);
              Alert.alert(
                'Error',
                error.response?.data?.error || 'Gagal menghapus nasabah',
              );
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ],
    );
  };

  const handleUpdate = async () => {
    if (!selectedNasabah) {
      return;
    }

    try {
      setIsProcessing(true);
      await apiClient.put(
        `/api/admin/nasabah/${selectedNasabah.id}/`,
        editForm,
      );
      fetchNasabah();
      setEditModalVisible(false);
      setModalVisible(false);
      Alert.alert('Sukses', 'Data nasabah berhasil diperbarui');
    } catch (error) {
      console.error('Update error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.error || 'Gagal memperbarui data nasabah',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const renderItem = ({item}) => (
    <TouchableOpacity
      style={styles.itemContainer}
      onPress={() => {
        setSelectedNasabah(item);
        setModalVisible(true);
      }}>
      <View style={styles.avatarContainer}>
        <Icon name="person-circle" size={40} color="#3F7D58" />
      </View>
      <View style={styles.itemContent}>
        <Text style={styles.itemHeader} numberOfLines={1}>
          {item.nama || 'Nama tidak tersedia'}
        </Text>
        <View style={styles.itemRow}>
          <MaterialIcons name="phone" size={16} color="#7f8c8d" />
          <Text style={styles.itemText}>{item.no_hp || '-'}</Text>
        </View>
        <View style={styles.itemRow}>
          <MaterialIcons
            name="account-balance-wallet"
            size={16}
            color="#7f8c8d"
          />
          <Text style={styles.itemText}>{item.nomor_rekening || '-'}</Text>
        </View>
      </View>
      <View style={styles.poinBadge}>
        <Text style={styles.poinText}>{item.poin || 0}</Text>
        <Text style={styles.poinLabel}>Poin</Text>
      </View>
    </TouchableOpacity>
  );

  if (!authChecked || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat data nasabah...</Text>
      </View>
    );
  }

  if (apiError) {
    return (
      <View style={styles.errorContainer}>
        <Icon name="warning" size={50} color="#e74c3c" />
        <Text style={styles.errorText}>{apiError}</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Coba Lagi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2c3e50" barStyle="light-content" />

      <LinearGradient
        colors={['#3F7D58', '#16610E']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <Text style={styles.headerTitle}>Daftar Nasabah</Text>
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            size={20}
            color="#95a5a6"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari nasabah..."
            placeholderTextColor="#95a5a6"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </LinearGradient>

      <FlatList
        data={filteredData}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#3F7D58']}
            tintColor="#3F7D58"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="people" size={50} color="#bdc3c7" />
            <Text style={styles.emptyText}>Tidak ada nasabah ditemukan</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />

      {/* Detail Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedNasabah && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Detail Nasabah</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <Icon name="close" size={24} color="#7f8c8d" />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalBody}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Nama</Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.nama || '-'}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Email</Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.email || '-'}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Nomor Rekening</Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.nomor_rekening || '-'}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Nomor HP</Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.no_hp || '-'}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Alamat</Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.alamat || '-'}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Total Poin</Text>
                    <Text style={[styles.detailValue, styles.poinHighlight]}>
                      {selectedNasabah.poin || 0}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>
                      Total Penyetoran (kg)
                    </Text>
                    <Text style={styles.detailValue}>
                      {selectedNasabah.total_penyetoran_kg || 0}
                    </Text>
                  </View>
                </View>

                <View style={styles.modalFooter}>
                  <TouchableOpacity
                    onPress={() => handleEdit(selectedNasabah)}
                    style={[styles.modalButton, styles.editButton]}>
                    <Text style={styles.modalButtonText}>Edit Data</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleDelete(selectedNasabah)}
                    style={[styles.modalButton, styles.deleteButton]}
                    disabled={isProcessing}>
                    {isProcessing ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.modalButtonText}>Hapus Nasabah</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Data Nasabah</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Icon name="close" size={24} color="#7f8c8d" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nama</Text>
                <TextInput
                  style={styles.formInput}
                  value={editForm.nama}
                  onChangeText={text => setEditForm({...editForm, nama: text})}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Email</Text>
                <TextInput
                  style={styles.formInput}
                  value={editForm.email}
                  onChangeText={text => setEditForm({...editForm, email: text})}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nomor HP</Text>
                <TextInput
                  style={styles.formInput}
                  value={editForm.no_hp}
                  onChangeText={text => setEditForm({...editForm, no_hp: text})}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Nomor Rekening</Text>
                <TextInput
                  style={styles.formInput}
                  value={editForm.nomor_rekening}
                  onChangeText={text =>
                    setEditForm({...editForm, nomor_rekening: text})
                  }
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Alamat</Text>
                <TextInput
                  style={styles.multilineInput}
                  value={editForm.alamat}
                  onChangeText={text =>
                    setEditForm({...editForm, alamat: text})
                  }
                  multiline
                />
              </View>
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                style={[styles.modalButton, styles.cancelButton]}>
                <Text style={styles.modalButtonText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUpdate}
                style={[styles.modalButton, styles.saveButton]}
                disabled={isProcessing}>
                {isProcessing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalButtonText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 15,
    height: 45,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#2c3e50',
  },
  listContent: {
    padding: 15,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 15,
    marginBottom: 10,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  avatarContainer: {
    marginRight: 15,
  },
  itemContent: {
    flex: 1,
  },
  itemHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  poinBadge: {
    backgroundColor: 'rgba(52, 152, 219, 0.1)',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    minWidth: 70,
  },
  poinText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3F7D58',
  },
  poinLabel: {
    fontSize: 12,
    color: '#7f8c8d',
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  errorText: {
    fontSize: 18,
    color: '#e74c3c',
    marginVertical: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#3F7D58',
    padding: 15,
    borderRadius: 10,
    width: '50%',
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 18,
    color: '#bdc3c7',
    marginTop: 15,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  modalBody: {
    padding: 20,
  },
  detailItem: {
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 5,
  },
  detailValue: {
    fontSize: 16,
    color: '#2c3e50',
  },
  poinHighlight: {
    color: '#3F7D58',
    fontWeight: 'bold',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
  },
  editButton: {
    backgroundColor: '#f39c12',
  },
  deleteButton: {
    backgroundColor: '#e74c3c',
  },
  saveButton: {
    backgroundColor: '#2ecc71',
  },
  cancelButton: {
    backgroundColor: '#95a5a6',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  formGroup: {
    marginBottom: 15,
  },
  formLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 5,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    fontSize: 16,
    color: '#2c3e50',
  },
  multilineInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    fontSize: 16,
    color: '#2c3e50',
    height: 80,
    textAlignVertical: 'top',
  },
});

export default ShowScreen;
