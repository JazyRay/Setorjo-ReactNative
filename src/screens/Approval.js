import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StatusBar,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import apiClient from '../api/client';

const ApprovalScreen = ({navigation}) => {
  const [submissions, setSubmissions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const fetchSubmissions = async () => {
    try {
      const response = await apiClient.get('/api/admin/list/penukaran/');
      setSubmissions(response.data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      Alert.alert('Error', 'Gagal memuat data pengajuan');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleApprove = async id => {
    Alert.alert(
      'Konfirmasi',
      'Anda yakin ingin menyetujui penukaran poin ini?',
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Setujui',
          onPress: async () => {
            setSelectedId(id);
            try {
              const response = await apiClient.patch(
                `/api/admin/list/penukaran/${id}/`,
                {status: 'approved'}
              );

              if (response.status === 200) {
                Alert.alert('Berhasil', 'Penukaran poin telah disetujui');
                setSubmissions(prev =>
                  prev.map(item =>
                    item.id === id ? {...item, status: 'approved'} : item,
                  ),
                );
              }
            } catch (error) {
              console.error('Approval error:', error);
              Alert.alert(
                'Error',
                error.response?.data?.error || 'Gagal menyetujui penukaran',
              );
            } finally {
              setSelectedId(null);
            }
          },
        },
      ],
    );
  };

  const handleReject = async id => {
    Alert.alert('Konfirmasi', 'Anda yakin ingin menolak penukaran poin ini?', [
      {
        text: 'Batal',
        style: 'cancel',
      },
      {
        text: 'Tolak',
        onPress: async () => {
          setSelectedId(id);
          try {
            // Menggunakan endpoint yang benar untuk menolak penukaran
            const response = await apiClient.patch(
              `/api/admin/list/penukaran/${id}/`,
              {status: 'rejected'}
            );

            if (response.status === 200) {
              Alert.alert('Berhasil', 'Penukaran poin berhasil ditolak');
              // Hapus item dari list karena backend akan menghapus data yang ditolak
              setSubmissions(prev => prev.filter(item => item.id !== id));
            } else if (response.status === 204) {
              // Jika backend mengembalikan 204 No Content (hapus data)
              Alert.alert('Berhasil', 'Penukaran poin berhasil ditolak');
              setSubmissions(prev => prev.filter(item => item.id !== id));
            }
          } catch (error) {
            console.error('Rejection error:', error);
            let errorMessage = 'Gagal menolak penukaran';

            if (error.response) {
              if (error.response.status === 404) {
                errorMessage = 'Data penukaran tidak ditemukan';
              } else if (error.response.data && error.response.data.error) {
                errorMessage = error.response.data.error;
              }
            }

            Alert.alert('Error', errorMessage);
          } finally {
            setSelectedId(null);
          }
        },
      },
    ]);
  };

  const handleDelete = async id => {
    Alert.alert(
      'Konfirmasi',
      'Anda yakin ingin menghapus data penukaran ini?',
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Hapus',
          onPress: async () => {
            setSelectedId(id);
            try {
              const response = await apiClient.delete(
                `/api/admin/list/penukaran/${id}/delete/`
              );

              if (response.status === 204) {
                Alert.alert('Berhasil', 'Data penukaran telah dihapus');
                setSubmissions(prev => prev.filter(item => item.id !== id));
              }
            } catch (error) {
              console.error('Delete error:', error);
              Alert.alert(
                'Error',
                error.response?.data?.error || 'Gagal menghapus data',
              );
            } finally {
              setSelectedId(null);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({item}) => (
    <View style={styles.submissionCard}>
      <View style={styles.cardHeader}>
        <View style={styles.userInfo}>
          <Icon name="person-circle" size={30} color="#3F7D58" />
          <View style={styles.userText}>
            <Text style={styles.nasabahName} numberOfLines={1}>
              {item.nama_nasabah}
            </Text>
            <Text style={styles.nasabahId}>ID: {item.nasabah_id}</Text>
          </View>
        </View>
        <View
          style={[
            styles.statusBadge,
            item.status === 'approved'
              ? styles.approvedBadge
              : item.status === 'rejected'
              ? styles.rejectedBadge
              : styles.pendingBadge,
          ]}>
          <Text style={styles.statusText}>
            {item.status === 'approved'
              ? 'Disetujui'
              : item.status === 'rejected'
              ? 'Ditolak'
              : 'Menunggu'}
          </Text>
        </View>
      </View>

      <View style={styles.poinContainer}>
        <View style={styles.poinItem}>
          <MaterialIcons
            name="account-balance-wallet"
            size={20}
            color="#3F7D58"
          />
          <Text style={styles.poinLabel}>Poin Nasabah:</Text>
          <Text style={styles.poinValue}>{item.poin_nasabah}</Text>
        </View>
        <View style={styles.poinItem}>
          <MaterialIcons name="swap-horiz" size={20} color="#e74c3c" />
          <Text style={styles.poinLabel}>Penukaran:</Text>
          <Text style={[styles.poinValue, styles.exchangeValue]}>
            {item.jumlah_poin}
          </Text>
        </View>
      </View>

      <View style={styles.timeContainer}>
        <Icon name="time" size={16} color="#7f8c8d" />
        <Text style={styles.timeText}>{item.waktu_penukaran}</Text>
      </View>

      {item.status === 'approved' && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item.id)}
          disabled={selectedId === item.id}>
          {selectedId === item.id ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="trash" size={16} color="#fff" />
              <Text style={styles.buttonText}>Hapus Data</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {item.status === 'pending' && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.approveButton}
            onPress={() => handleApprove(item.id)}
            disabled={selectedId === item.id}>
            {selectedId === item.id ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon name="checkmark" size={16} color="#fff" />
                <Text style={styles.buttonText}>Setujui</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rejectButton}
            onPress={() => handleReject(item.id)}
            disabled={selectedId === item.id}>
            {selectedId === item.id ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Icon name="close" size={16} color="#fff" />
                <Text style={styles.buttonText}>Tolak</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat data penukaran...</Text>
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
        <Text style={styles.headerTitle}>Persetujuan Penukaran Poin</Text>
      </LinearGradient>

      <FlatList
        data={submissions}
        renderItem={renderItem}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSubmissions();
            }}
            colors={['#3F7D58']}
            tintColor="#3F7D58"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="document-text" size={50} color="#bdc3c7" />
            <Text style={styles.emptyText}>Tidak ada pengajuan penukaran</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  listContent: {
    padding: 15,
  },
  submissionCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 15,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userText: {
    marginLeft: 10,
    flex: 1,
  },
  nasabahName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  nasabahId: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  pendingBadge: {
    backgroundColor: '#f39c12',
  },
  approvedBadge: {
    backgroundColor: '#27ae60',
  },
  rejectedBadge: {
    backgroundColor: '#e74c3c',
  },
  poinContainer: {
    marginBottom: 15,
  },
  poinItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  poinLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginLeft: 10,
    marginRight: 5,
  },
  poinValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  exchangeValue: {
    color: '#e74c3c',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  timeText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginLeft: 5,
    fontStyle: 'italic',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  approveButton: {
    backgroundColor: '#27ae60',
    flex: 1,
    marginRight: 5,
    borderRadius: 25,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectButton: {
    backgroundColor: '#e74c3c',
    flex: 1,
    marginLeft: 5,
    borderRadius: 25,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    backgroundColor: '#d35400',
    width: '100%',
    borderRadius: 25,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 5,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#bdc3c7',
    marginTop: 15,
    textAlign: 'center',
  },
});

export default ApprovalScreen;
