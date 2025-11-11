import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  ScrollView,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Modal,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const {width} = Dimensions.get('window');

const NasabahScreen = () => {
  const navigation = useNavigation();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalDeposits: 0,
    totalApprovedExchanges: 0,
  });
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const [selectedNews, setSelectedNews] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const response = await apiClient.get('/api/profile/');
      setProfile(response.data);

      const now = new Date();
      const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      };
      setCurrentDate(now.toLocaleDateString('id-ID', options));
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Gagal memuat profil!');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const [depositResponse, exchangeResponse] = await Promise.all([
        apiClient.get('/api/nasabah/waste-deposits/'),
        apiClient.get('/api/nasabah/point-exchanges/'),
      ]);

      const approvedExchanges = exchangeResponse.data.filter(
        exchange => exchange.status === 'approved',
      ).length;

      setStats({
        totalDeposits: depositResponse.data.total_penyetoran || 0,
        totalApprovedExchanges: approvedExchanges,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }, []);

  const loadNews = useCallback(async () => {
    try {
      setNewsLoading(true);
      const response = await apiClient.get('/api/news/');

      const formattedNews = response.data.map(item => ({
        id: item.id,
        title: item.title,
        content: item.content,
        created_at_formatted: item.created_at_formatted,
        created_by_name: item.created_by_name,
      }));

      setNews(formattedNews);
    } catch (error) {
      console.error('Error loading news:', error);
      Alert.alert(
        'Error',
        'Gagal memuat berita. Pastikan koneksi internet Anda stabil.',
      );
      setNews([]);
    } finally {
      setNewsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
    loadStats();
    loadNews();
  }, [loadProfile, loadStats, loadNews]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadProfile(), loadStats(), loadNews()]);
    setRefreshing(false);
  }, [loadProfile, loadStats, loadNews]);

  const handleLogout = async () => {
    Alert.alert(
      'Konfirmasi',
      'Apakah Anda yakin ingin keluar?',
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

  const handleNewsPress = item => {
    setSelectedNews(item);
    setModalVisible(true);
  };

  const renderNewsItem = ({item}) => (
    <TouchableOpacity
      style={styles.newsCard}
      onPress={() => handleNewsPress(item)}>
      <View style={styles.newsContent}>
        <Text style={styles.newsTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.newsPreview} numberOfLines={3}>
          {item.content}
        </Text>
        <View style={styles.newsFooter}>
          <Text style={styles.newsDate}>{item.created_at_formatted}</Text>
          <Text style={styles.newsAuthor}>{item.created_by_name}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2c3e50" />

      <LinearGradient
        colors={['#3F7D58', '#3F7D58']}
        style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <View style={styles.headerSpacer} />
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.7}>
            <View style={styles.logoutButtonContent}>
              <Icon name="log-out-outline" size={20} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.profileContainer}>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => navigation.navigate('ProfileNasabah')}>
            <Ionicons name="person-circle" size={60} color="#fff" />
          </TouchableOpacity>
          <View style={styles.profileInfo}>
            <Text style={styles.nasabahName}>{profile?.nama}</Text>
            <Text style={styles.welcomeDate}>{currentDate}</Text>
            <View style={styles.pointsContainer}>
              <Ionicons name="trophy" size={20} color="#f1c40f" />
              <Text style={styles.nasabahAvailablePoin}>
                {profile?.available_poin} Poin
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3F7D58']}
          />
        }>
        <View style={styles.newsSection}>
          <Text style={styles.sectionTitle}>Berita Terkini</Text>
          {newsLoading ? (
            <View style={styles.newsLoading}>
              <ActivityIndicator size="large" color="#3F7D58" />
            </View>
          ) : news.length > 0 ? (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={news}
              keyExtractor={item => item.id.toString()}
              renderItem={renderNewsItem}
              contentContainerStyle={styles.newsList}
            />
          ) : (
            <View style={styles.emptyNews}>
              <Icon name="newspaper" size={40} color="#bdc3c7" />
              <Text style={styles.emptyNewsText}>
                Tidak ada berita tersedia
              </Text>
            </View>
          )}
        </View>

        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <MaterialIcons name="account-balance" size={30} color="#27ae60" />
            <Text style={styles.summaryNumber}>{stats.totalDeposits} kg</Text>
            <Text style={styles.summaryLabel}>Total Penyetoran</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="calendar" size={30} color="#e74c3c" />
            <Text style={styles.summaryNumber}>
              {stats.totalApprovedExchanges}
            </Text>
            <Text style={styles.summaryLabel}>Transaksi</Text>
          </View>
        </View>

        <View style={styles.quickActionsContainer}>
          <Text style={styles.sectionTitle}>Aksi Cepat</Text>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={[styles.quickActionButton, styles.exchangeButton]}
              onPress={() =>
                navigation.navigate('Exchange', {
                  nama: profile?.nama,
                  poin: profile?.available_poin,
                })
              }>
              <Ionicons name="gift" size={30} color="#fff" />
              <Text style={styles.quickActionText}>Tukar Poin</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionButton, styles.historyButton]}
              onPress={() => navigation.navigate('HistoryNasabah')}>
              <Ionicons name="time" size={30} color="#fff" />
              <Text style={styles.quickActionText}>Riwayat Setoran</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.quickActionsRow}>
            <TouchableOpacity
              style={[styles.quickActionButton, styles.pointHistoryButton]}
              onPress={() => navigation.navigate('HistoryPoin')}>
              <MaterialIcons name="history" size={30} color="#fff" />
              <Text style={styles.quickActionText}>Riwayat Penukaran</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickActionButton, styles.infoButton]}
              onPress={() => navigation.navigate('Info')}>
              <Ionicons name="information-circle" size={30} color="#fff" />
              <Text style={styles.quickActionText}>Info</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}>
              <Icon name="close" size={24} color="#2c3e50" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>{selectedNews?.title}</Text>
            <View style={styles.modalMeta}>
              <Text style={styles.modalDate}>
                {selectedNews?.created_at_formatted}
              </Text>
              <Text style={styles.modalAuthor}>
                Oleh: {selectedNews?.created_by_name}
              </Text>
            </View>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.modalText}>
                {selectedNews?.content || 'Tidak ada konten'}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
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
    fontSize: 16,
    color: '#2c3e50',
    marginTop: 20,
  },
  headerContainer: {
    paddingTop: StatusBar.currentHeight + 10,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'flex-end', // Diubah dari space-between ke flex-end
    alignItems: 'center',
    marginBottom: 15,
  },
  headerSpacer: {
    flex: 1, // Untuk menyeimbangkan layout
  },
  logoutButton: {
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5, // Dikurangi dari 10 ke 5 untuk naikkan posisi
  },
  profileButton: {
    marginRight: 15,
  },
  profileInfo: {
    flex: 1,
  },
  nasabahName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  welcomeDate: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 15,
    alignSelf: 'flex-start',
  },
  nasabahAvailablePoin: {
    fontSize: 16,
    color: '#fff',
    marginLeft: 5,
    fontWeight: '600',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 30,
  },
  newsSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  newsLoading: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newsList: {
    paddingHorizontal: 5,
  },
  newsCard: {
    width: width * 0.7,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginRight: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    padding: 15,
  },
  newsContent: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  newsPreview: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 10,
  },
  newsFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  newsDate: {
    fontSize: 12,
    color: '#7f8c8d',
  },
  newsAuthor: {
    fontSize: 12,
    color: '#7f8c8d',
    fontStyle: 'italic',
  },
  emptyNews: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  emptyNewsText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 10,
    textAlign: 'center',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    width: width * 0.43,
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    elevation: 2,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginVertical: 5,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  quickActionsContainer: {
    marginBottom: 20,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  quickActionButton: {
    width: width * 0.43,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  exchangeButton: {
    backgroundColor: '#27ae60',
  },
  historyButton: {
    backgroundColor: '#3498db',
  },
  quickActionText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  pointHistoryButton: {
    backgroundColor: '#f39c12',
  },
  infoButton: {
    backgroundColor: '#9b59b6',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContent: {
    width: width * 0.9,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    maxHeight: '80%',
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 5,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
  },
  modalMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  modalDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  modalAuthor: {
    fontSize: 14,
    color: '#7f8c8d',
    fontStyle: 'italic',
  },
  modalScroll: {
    maxHeight: 200,
  },
  modalText: {
    fontSize: 16,
    color: '#34495e',
    lineHeight: 24,
  },
});

export default NasabahScreen;
