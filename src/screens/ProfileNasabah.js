import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const ProfileNasabahScreen = ({navigation}) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);

  const loadProfile = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await apiClient.get('/api/profile/', {
        headers: {Authorization: `Token ${token}`},
      });
      setProfile(response.data);
      setProfileError(null);
    } catch (err) {
      console.error(err);
      setProfileError('Gagal memuat profil!');
      Alert.alert('Error', 'Gagal memuat profil!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleLogout = async () => {
    Alert.alert(
      'Konfirmasi Keluar',
      'Apakah Anda yakin ingin keluar dari akun?',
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
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Gagal keluar!');
            }
          },
        },
      ],
      {cancelable: false},
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat profil...</Text>
      </View>
    );
  }

  if (profileError) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="warning" size={50} color="#e74c3c" />
        <Text style={styles.errorText}>{profileError}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => {
            setProfileError(null);
            setLoading(true);
            loadProfile();
          }}>
          <Text style={styles.retryButtonText}>Coba Lagi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <StatusBar backgroundColor="#3F7D58" barStyle="light-content" />

      <LinearGradient
        colors={['#3F7D58', '#16610E']}
        style={styles.headerContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person-circle" size={80} color="#fff" />
          </View>
          <Text style={styles.profileName}>{profile?.nama}</Text>
          <View style={styles.pointsContainer}>
            <MaterialCommunityIcons
              name="star-circle"
              size={20}
              color="#f1c40f"
            />
            <Text style={styles.pointsText}>
              {profile?.available_poin} Poin
            </Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.detailsContainer}>
        <View style={styles.detailCard}>
          <View style={styles.detailItem}>
            <Ionicons
              name="person"
              size={24}
              color="#3F7D58"
              style={styles.detailIcon}
            />
            <View>
              <Text style={styles.detailLabel}>Nama Lengkap</Text>
              <Text style={styles.detailValue}>{profile?.nama}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <MaterialCommunityIcons
              name="bank"
              size={24}
              color="#3F7D58"
              style={styles.detailIcon}
            />
            <View>
              <Text style={styles.detailLabel}>Nomor Rekening</Text>
              <Text style={styles.detailValue}>
                {profile?.nomor_rekening || 'Belum diatur'}
              </Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons
              name="home"
              size={24}
              color="#3F7D58"
              style={styles.detailIcon}
            />
            <View>
              <Text style={styles.detailLabel}>Alamat</Text>
              <Text style={styles.detailValue}>{profile?.alamat || '-'}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons
              name="call"
              size={24}
              color="#3F7D58"
              style={styles.detailIcon}
            />
            <View>
              <Text style={styles.detailLabel}>Nomor HP</Text>
              <Text style={styles.detailValue}>{profile?.no_hp || '-'}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <MaterialCommunityIcons
              name="email"
              size={24}
              color="#3F7D58"
              style={styles.detailIcon}
            />
            <View>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={styles.detailValue}>{profile?.email || '-'}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.actionButton, styles.primaryButton]}
          onPress={() =>
            navigation.navigate('Exchange', {
              nama: profile?.nama,
              poin: profile?.available_poin,
            })
          }>
          <MaterialCommunityIcons name="gift" size={24} color="#fff" />
          <Text style={styles.actionButtonText}>Tukar Poin</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.logoutButton]}
          onPress={handleLogout}>
          <Ionicons name="log-out" size={24} color="#e74c3c" />
          <Text style={styles.logoutButtonText}>Keluar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f5f5f5',
  },
  headerContainer: {
    paddingTop: StatusBar.currentHeight + 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 5,
  },
  backButton: {
    position: 'absolute',
    top: StatusBar.currentHeight + 10,
    left: 20,
    zIndex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    marginTop: 20,
  },
  avatarContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 20,
  },
  pointsText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
    marginLeft: 5,
  },
  detailsContainer: {
    padding: 20,
    marginTop: 20,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  detailIcon: {
    marginRight: 15,
  },
  detailLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 3,
  },
  detailValue: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    elevation: 2,
  },
  editButton: {
    backgroundColor: '#2ecc71',
  },
  primaryButton: {
    backgroundColor: '#3F7D58',
  },
  logoutButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
    color: '#fff',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
    color: '#e74c3c',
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
    backgroundColor: '#fff',
    padding: 20,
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
});

export default ProfileNasabahScreen;
