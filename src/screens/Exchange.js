import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import {Picker} from '@react-native-picker/picker';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import apiClient from '../api/client';

const ExchangeScreen = ({navigation, route}) => {
  const [poinData, setPoinData] = useState({
    available: route.params?.poin || 0,
    reserved: 0,
  });
  const [selectedPoints, setSelectedPoints] = useState(50000);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState('idle');
  const [currentSubmissionId, setCurrentSubmissionId] = useState(null);

  const checkLatestSubmission = async () => {
    try {
      const response = await apiClient.get('/api/nasabah/penukaran/status');

      if (response.data && response.data.length > 0) {
        const latest = response.data[0];
        setCurrentSubmissionId(latest.id);
        setSubmissionStatus(latest.status);

        if (latest.status === 'approved') {
          setPoinData(prev => ({
            available: prev.available,
            reserved: prev.reserved - latest.jumlah_poin,
          }));
        }
      } else {
        setSubmissionStatus('idle');
      }
    } catch (error) {
      console.error('Error checking status:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileResponse = await apiClient.get('/api/profile/');

        setPoinData({
          available: profileResponse.data.available_poin,
          reserved: profileResponse.data.reserved_poin || 0,
        });

        await checkLatestSubmission();
      } catch (error) {
        console.error('Fetch error:', error);
        Alert.alert('Error', 'Gagal memuat data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(checkLatestSubmission, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async () => {
    if (submissionStatus === 'pending') {
      Alert.alert(
        'Konfirmasi',
        'Apakah Anda ingin membatalkan pengajuan penukaran?',
        [
          {text: 'Tidak', style: 'cancel'},
          {
            text: 'Ya',
            onPress: cancelSubmission,
            style: 'destructive',
          },
        ],
      );
      return;
    }

    if (selectedPoints > poinData.available) {
      Alert.alert(
        'Poin Tidak Cukup',
        'Poin yang Anda miliki tidak mencukupi untuk penukaran ini',
      );
      return;
    }

    Alert.alert(
      'Konfirmasi Penukaran',
      `Apakah Anda yakin ingin mengajukan penukaran poin sebesar ${selectedPoints.toLocaleString()} poin?`,
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Ya, Ajukan',
          onPress: async () => {
            setIsSubmitting(true);
            try {
              const response = await apiClient.post('/api/nasabah/penukaran/', {
                jumlah_poin: selectedPoints,
                keterangan: `Penukaran ${selectedPoints} poin`,
              });

              if (response.status === 201) {
                setCurrentSubmissionId(response.data.id);
                setSubmissionStatus('pending');
                setPoinData(prev => ({
                  available: prev.available - selectedPoints,
                  reserved: prev.reserved + selectedPoints,
                }));
                Alert.alert(
                  'Berhasil',
                  'Pengajuan penukaran poin berhasil dikirim!',
                );
              }
            } catch (error) {
              console.error('Submission error:', error.response?.data);
              Alert.alert(
                'Error',
                error.response?.data?.error || 'Gagal mengajukan penukaran',
              );
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const cancelSubmission = async () => {
    try {
      const response = await apiClient.delete(
        `/api/nasabah/penukaran/${currentSubmissionId}/`,
      );

      if (response.status === 204) {
        setSubmissionStatus('idle');
        setCurrentSubmissionId(null);
        setPoinData(prev => ({
          available: prev.available + selectedPoints,
          reserved: prev.reserved - selectedPoints,
        }));
        Alert.alert('Berhasil', 'Pengajuan berhasil dibatalkan');
      }
    } catch (error) {
      console.error('Cancel error:', error);
      if (error.response?.status === 401) {
        Alert.alert('Error', 'Sesi telah habis, silakan login kembali');
        navigation.navigate('Login');
      } else {
        Alert.alert(
          'Error',
          error.response?.data?.detail || 'Gagal membatalkan pengajuan',
        );
      }
    }
  };

  const getButtonState = () => {
    if (isSubmitting) {
      return {
        text:
          submissionStatus === 'pending' ? 'Membatalkan...' : 'Mengajukan...',
        disabled: true,
        color: '#FFA500',
        icon: 'loading',
      };
    }

    switch (submissionStatus) {
      case 'pending':
        return {
          text: 'Menunggu Persetujuan',
          disabled: false,
          color: '#FFA500',
          icon: 'hourglass-empty',
        };
      case 'approved':
        return {
          text: 'Penukaran Disetujui',
          disabled: true,
          color: '#4CAF50',
          icon: 'check-circle',
        };
      default:
        return {
          text: 'Ajukan Penukaran Poin',
          disabled: false,
          color: '#16610E',
          icon: 'send',
        };
    }
  };

  const buttonState = getButtonState();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
        <Text style={styles.loadingText}>Memuat data poin...</Text>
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
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Penukaran Poin</Text>
      </LinearGradient>

      <View style={styles.cardContainer}>
        <View style={[styles.poinCard, styles.availableCard]}>
          <Icon name="account-balance-wallet" size={30} color="#2ecc71" />
          <Text style={styles.poinCardLabel}>Poin Tersedia</Text>
          <Text style={styles.poinCardValue}>
            {poinData.available.toLocaleString()}
          </Text>
        </View>

        <View style={[styles.poinCard, styles.reservedCard]}>
          <Icon name="pending-actions" size={30} color="#e67e22" />
          <Text style={styles.poinCardLabel}>Poin Diproses</Text>
          <Text style={styles.poinCardValue}>
            {poinData.reserved.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.sectionTitle}>Pilih Jumlah Poin</Text>

        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedPoints}
            onValueChange={setSelectedPoints}
            style={styles.picker}
            dropdownIconColor="#3F7D58"
            enabled={submissionStatus === 'idle'}>
            <Picker.Item label="50.000 Poin" value={50000} />
            <Picker.Item label="100.000 Poin" value={100000} />
            <Picker.Item label="200.000 Poin" value={200000} />
          </Picker>
        </View>

        <Text style={styles.noteText}>
          Poin akan diproses dalam 1-2 hari kerja setelah disetujui
        </Text>

        <TouchableOpacity
          style={[
            styles.actionButton,
            {backgroundColor: buttonState.color},
            selectedPoints > poinData.available &&
              submissionStatus === 'idle' &&
              styles.disabledButton,
          ]}
          onPress={handleSubmit}
          disabled={
            (selectedPoints > poinData.available &&
              submissionStatus === 'idle') ||
            isSubmitting
          }>
          <Icon name={buttonState.icon} size={24} color="#fff" />
          <Text style={styles.actionButtonText}>{buttonState.text}</Text>
          {isSubmitting && (
            <ActivityIndicator color="#fff" style={styles.buttonSpinner} />
          )}
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Informasi Penukaran Poin</Text>
        <View style={styles.infoItem}>
          <Icon name="info" size={20} color="#3F7D58" />
          <Text style={styles.infoText}>
            Minimal penukaran poin adalah 50.000 poin
          </Text>
        </View>
        <View style={styles.infoItem}>
          <Icon name="info" size={20} color="#3F7D58" />
          <Text style={styles.infoText}>
            Pengajuan penukaran poin bisa dibatalkan dengan menekan tombol
            Menunggu Persetujuan
          </Text>
        </View>
        <View style={styles.infoItem}>
          <Icon name="info" size={20} color="#3F7D58" />
          <Text style={styles.infoText}>
            Poin akan berkurang ketika sudah mendapat persetujuan dari admin
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f5f5f5',
    paddingBottom: 30,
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
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 5,
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  cardContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
  },
  poinCard: {
    width: '48%',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  availableCard: {
    backgroundColor: '#fff',
  },
  reservedCard: {
    backgroundColor: '#fff',
  },
  poinCardLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 10,
  },
  poinCardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginTop: 5,
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    marginBottom: 20,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    color: '#2c3e50',
  },
  noteText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 20,
    textAlign: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    elevation: 2,
  },
  disabledButton: {
    opacity: 0.6,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  buttonSpinner: {
    marginLeft: 10,
  },
  infoContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginHorizontal: 20,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    marginLeft: 10,
  },
});

export default ExchangeScreen;
