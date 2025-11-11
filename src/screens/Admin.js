import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const {width} = Dimensions.get('window');

const AdminScreen = () => {
  const navigation = useNavigation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalNasabah: 0,
    pendingApprovals: 0,
    totalDepositsKg: 0,
  });
  const [showDepositDetails, setShowDepositDetails] = useState(false);
  const [depositDetails, setDepositDetails] = useState([]);
  const [depositStats, setDepositStats] = useState({});

  const loadData = async () => {
    try {
      await AsyncStorage.getItem('userToken');

      const [profileResponse, statsResponse, nasabahResponse, depositResponse] =
        await Promise.all([
          apiClient.get('/api/profile/'),
          apiClient.get('/api/admin/stats/'),
          apiClient.get('/api/admin/nasabah/'),
          apiClient.get('/api/admin/deposit-history/'),
        ]);

      const totalDepositsKg = nasabahResponse.data.reduce((total, nasabah) => {
        return total + parseFloat(nasabah.total_penyetoran_kg || 0);
      }, 0);

      const depositStatsTemp = {};
      depositResponse.data.forEach(deposit => {
        const wasteType = deposit.waste_type;
        const weight = parseFloat(deposit.weight_kg);

        if (!depositStatsTemp[wasteType]) {
          depositStatsTemp[wasteType] = {
            totalWeight: 0,
            count: 0,
          };
        }

        depositStatsTemp[wasteType].totalWeight += weight;
        depositStatsTemp[wasteType].count += 1;
      });

      setProfile(profileResponse.data);
      setStats({
        totalNasabah: statsResponse.data.total_nasabah,
        pendingApprovals: statsResponse.data.pending_approvals,
        totalDepositsKg: totalDepositsKg,
      });
      setDepositDetails(depositResponse.data);
      setDepositStats(depositStatsTemp);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Gagal memuat data dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = async () => {
    Alert.alert(
      'Konfirmasi Keluar',
      'Anda yakin ingin keluar dari akun admin?',
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Keluar',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove([
                'userToken',
                'userRole',
                'userData',
              ]);
              navigation.replace('Login');
            } catch (error) {
              console.error(error);
              Alert.alert('Error', 'Gagal keluar!');
            }
          },
        },
      ],
      {cancelable: false},
    );
  };

  const showDepositBreakdown = () => {
    if (Object.keys(depositStats).length === 0) {
      Alert.alert('Info', 'Belum ada data penyetoran sampah');
      return;
    }
    setShowDepositDetails(true);
  };

  const features = [
    {
      id: 1,
      title: 'Kelola Nasabah',
      icon: 'people',
      screen: 'Show',
      iconType: 'ionicons',
      colors: ['#4A90E2', '#6BBAEC'],
    },
    {
      id: 2,
      title: 'Riwayat Penyetoran',
      icon: 'swap-horiz',
      screen: 'History',
      iconType: 'material',
      colors: ['#FF7D7D', '#FF9E9E'],
    },
    {
      id: 3,
      title: 'Laporan',
      icon: 'bar-chart',
      screen: 'Reports',
      iconType: 'ionicons',
      colors: ['#FFB74D', '#FFCC80'],
    },
    {
      id: 4,
      title: 'Verifikasi Poin',
      icon: 'checkmark-done',
      screen: 'Approval',
      iconType: 'ionicons',
      colors: ['#4ec992', '#6DD4A8'],
    },
    {
      id: 5,
      title: 'Berita',
      icon: 'newspaper',
      screen: 'Information',
      iconType: 'ionicons',
      colors: ['#9b59b6', '#8e44ad'],
    },
  ];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4ec992" />
        <Text style={styles.loadingText}>Memuat dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#3F7D58']}
          tintColor="#3F7D58"
        />
      }
      showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#2c3e50" />

      <LinearGradient
        colors={['#3F7D58', '#16610E']}
        style={styles.headerContainer}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.welcomeText}>Selamat Datang</Text>
            <Text style={styles.nameText}>{profile?.nama || 'Admin'}</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}>
              <Ionicons name="log-out" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.blueCard]}>
          <Ionicons name="people" size={24} style={styles.blueIcon} />
          <Text style={styles.statNumberBlue}>{stats.totalNasabah}</Text>
          <Text style={styles.statLabel}>Total Nasabah</Text>
        </View>
        <View style={[styles.statCard, styles.redCard]}>
          <MaterialIcons
            name="pending-actions"
            size={24}
            style={styles.redIcon}
          />
          <Text style={styles.statNumberRed}>{stats.pendingApprovals}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
        <TouchableOpacity
          style={[styles.statCard, styles.greenCard]}
          onPress={showDepositBreakdown}>
          <MaterialIcons name="recycling" size={24} style={styles.greenIcon} />
          <Text style={styles.statNumberGreen}>
            {stats.totalDepositsKg.toFixed(2)}
          </Text>
          <Text style={styles.statLabel}>Total Setoran (kg)</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fitur Utama</Text>
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionBlue}
            onPress={() => navigation.navigate('Add')}>
            <Ionicons name="person-add" size={24} color="#fff" />
            <Text style={styles.quickActionText}>Tambah Nasabah</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickActionGreen}
            onPress={() => navigation.navigate('Deposit')}>
            <Ionicons name="trash-bin" size={24} color="#fff" />
            <Text style={styles.quickActionText}>Setorkan Sampah</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Features Grid */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Menu Admin</Text>
        <View style={styles.featureGrid}>
          {features.map(feature => (
            <TouchableOpacity
              key={feature.id}
              style={styles.featureCard}
              onPress={() => navigation.navigate(feature.screen)}>
              <LinearGradient
                colors={feature.colors}
                style={styles.featureGradient}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}>
                {feature.iconType === 'ionicons' ? (
                  <Ionicons name={feature.icon} size={28} color="#fff" />
                ) : (
                  <MaterialIcons name={feature.icon} size={28} color="#fff" />
                )}
                <Text style={styles.featureTitle}>{feature.title}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Penukaran Poin oleh Admin */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Penukaran Poin</Text>
        <View style={styles.exchangeContainer}>
          <TouchableOpacity
            style={styles.exchangeButton}
            onPress={() => navigation.navigate('ExchangeAdmin')}>
            <MaterialIcons name="swap-horiz" size={28} color="#fff" />
            <Text style={styles.exchangeButtonText}>Tukar Poin Nasabah</Text>
          </TouchableOpacity>
          <Text style={styles.exchangeNote}>
            Tukar Poin langsung dari Admin
          </Text>
        </View>
      </View>

      {/* Modal Detail Setoran */}
      <Modal
        visible={showDepositDetails}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowDepositDetails(false)}>
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={['#3F7D58', '#16610E']}
            style={styles.modalHeader}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}>
            <Text style={styles.modalTitle}>Detail Setoran Sampah</Text>
            <TouchableOpacity onPress={() => setShowDepositDetails(false)}>
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>

          <View style={styles.modalContent}>
            <Text style={styles.summaryTitle}>
              Total Setoran: {stats.totalDepositsKg.toFixed(2)} kg
            </Text>

            <View style={styles.statsSummary}>
              {Object.entries(depositStats).map(([wasteType, data]) => (
                <View key={wasteType} style={styles.statItem}>
                  <Text style={styles.wasteType}>{wasteType}</Text>
                  <View style={styles.statDetails}>
                    <Text style={styles.statValue}>
                      {data.totalWeight.toFixed(2)} kg
                    </Text>
                    <Text style={styles.statCount}>
                      ({data.count} transaksi)
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <Text style={styles.recentTitle}>Transaksi Terakhir:</Text>
            <FlatList
              data={depositDetails.slice(0, 5)}
              keyExtractor={(item, index) => index.toString()}
              renderItem={({item}) => (
                <View style={styles.depositItem}>
                  <View style={styles.depositInfo}>
                    <Text style={styles.depositNasabah}>
                      {item.nasabah_name}
                    </Text>
                    <Text style={styles.depositType}>
                      {item.waste_type} - {item.weight_kg} kg
                    </Text>
                    <Text style={styles.depositDate}>
                      {new Date(item.created_at).toLocaleDateString('id-ID')}
                    </Text>
                  </View>
                  <Text style={styles.depositPoints}>
                    +{item.points_earned} poin
                  </Text>
                </View>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>Belum ada transaksi</Text>
              }
            />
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
    paddingTop: StatusBar.currentHeight + 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
  },
  welcomeText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  nameText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  logoutButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
  },
  statCard: {
    width: width * 0.28,
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  blueCard: {
    borderTopWidth: 3,
    borderTopColor: '#4A90E2',
  },
  redCard: {
    borderTopWidth: 3,
    borderTopColor: '#FF7D7D',
  },
  greenCard: {
    borderTopWidth: 3,
    borderTopColor: '#4ec992',
  },
  blueIcon: {
    color: '#4A90E2',
  },
  redIcon: {
    color: '#FF7D7D',
  },
  greenIcon: {
    color: '#4ec992',
  },
  statNumberBlue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 5,
    color: '#4A90E2',
  },
  statNumberRed: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 5,
    color: '#FF7D7D',
  },
  statNumberGreen: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 5,
    color: '#4ec992',
  },
  statLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  seeAllText: {
    color: '#3F7D58',
    fontSize: 14,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  quickActionBlue: {
    width: width * 0.43,
    borderRadius: 10,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    backgroundColor: '#4A90E2',
  },
  quickActionGreen: {
    width: width * 0.43,
    borderRadius: 10,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    backgroundColor: '#4ec992',
  },
  quickActionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 10,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: width * 0.43,
    height: width * 0.35,
    marginBottom: 15,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  featureGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },
  featureTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  exchangeContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    elevation: 3,
  },
  exchangeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8e44ad',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  exchangeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  exchangeNote: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    paddingTop: StatusBar.currentHeight + 20,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalContent: {
    padding: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 20,
    textAlign: 'center',
  },
  statsSummary: {
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  statItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  wasteType: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
    flex: 2,
  },
  statDetails: {
    flex: 1,
    alignItems: 'flex-end',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3F7D58',
  },
  statCount: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  recentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
  },
  depositItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  depositInfo: {
    flex: 2,
  },
  depositNasabah: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  depositType: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 3,
  },
  depositDate: {
    fontSize: 12,
    color: '#bdc3c7',
    marginTop: 3,
  },
  depositPoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  emptyText: {
    textAlign: 'center',
    color: '#7f8c8d',
    fontStyle: 'italic',
    marginTop: 20,
  },
});

export default AdminScreen;
