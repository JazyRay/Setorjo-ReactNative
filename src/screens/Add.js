import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import apiClient from '../api/client';

function AddScreen({navigation}) {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  // Check if all required fields are filled
  const isFormValid = () => {
    return (
      name.trim() !== '' &&
      address.trim() !== '' &&
      phone.trim() !== '' &&
      accountNumber.trim() !== ''
    );
  };

  const validateInputs = () => {
    let valid = true;
    const newErrors = {
      name: '',
      phone: '',
      email: '',
      address: '',
    };

    // Name validation (letters only)
    if (!name.trim()) {
      newErrors.name = 'Nama lengkap diperlukan';
      valid = false;
    } else if (/[0-9]/.test(name)) {
      newErrors.name = 'Nama tidak boleh mengandung angka';
      valid = false;
    }

    // Phone validation (numbers only)
    if (!phone) {
      newErrors.phone = 'Nomor HP diperlukan';
      valid = false;
    } else if (!/^[0-9]+$/.test(phone)) {
      newErrors.phone = 'Nomor HP hanya boleh mengandung angka';
      valid = false;
    } else if (phone.length < 10 || phone.length > 13) {
      newErrors.phone = 'Nomor HP harus 10-13 digit';
      valid = false;
    }

    // Strict email validation (must end with @gmail.com)
    if (email) {
      if (!email.match(/^[a-zA-Z0-9._-]+@gmail\.com$/)) {
        newErrors.email = 'Harus menggunakan @gmail.com';
        valid = false;
      }
    }

    // Address validation
    if (!address.trim()) {
      newErrors.address = 'Alamat diperlukan';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSave = async () => {
    if (!validateInputs()) {
      return;
    }

    setIsLoading(true);

    try {
      // Token tidak digunakan, jadi kita hapus deklarasi ini
      await AsyncStorage.getItem('userToken');
      const response = await apiClient.post('/api/admin/register-nasabah/', {
        nama: name,
        alamat: address,
        no_hp: phone,
        email: email || `${name.replace(/\s+/g, '').toLowerCase()}@gmail.com`,
        password: phone,
        nomor_rekening: accountNumber,
      });

      if (response.status === 201) {
        Alert.alert('Berhasil', 'Nasabah baru berhasil didaftarkan', [
          {text: 'OK', onPress: () => navigation.goBack()},
        ]);
      }
    } catch (error) {
      console.error('Error adding customer:', error.response?.data);
      let errorMessage = 'Gagal menambahkan nasabah baru';

      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.email) {
        errorMessage = 'Email sudah digunakan';
      } else if (error.response?.data?.no_hp) {
        errorMessage = 'Nomor HP sudah terdaftar';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNameChange = text => {
    const filteredText = text.replace(/[0-9]/g, '');
    setName(filteredText);
    if (errors.name) {
      setErrors({...errors, name: ''});
    }
  };

  const handlePhoneChange = text => {
    const filteredText = text.replace(/[^0-9]/g, '');
    setPhone(filteredText);
    if (errors.phone) {
      setErrors({...errors, phone: ''});
    }
  };

  const handleEmailChange = text => {
    const cleanedText = text.toLowerCase().replace(/\s+/g, '');
    setEmail(cleanedText);
    if (errors.email) {
      setErrors({...errors, email: ''});
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <StatusBar backgroundColor="#2c3e50" barStyle="light-content" />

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
        <Text style={styles.headerTitle}>Tambah Nasabah Baru</Text>
      </LinearGradient>

      <View style={styles.formContainer}>
        {/* Name Input */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <Icon name="person" size={18} color="#3498db" /> Nama Lengkap
          </Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder="Masukkan nama lengkap"
            placeholderTextColor="#95a5a6"
            value={name}
            onChangeText={handleNameChange}
            autoCapitalize="words"
          />
          {errors.name ? (
            <Text style={styles.errorText}>{errors.name}</Text>
          ) : null}
        </View>

        {/* Account Number */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <MaterialCommunityIcons name="bank" size={18} color="#3498db" />{' '}
            Nomor Rekening
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Masukkan nomor rekening"
            placeholderTextColor="#95a5a6"
            value={accountNumber}
            onChangeText={setAccountNumber}
            keyboardType="default"
          />
        </View>

        {/* Address */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <Icon name="home" size={18} color="#3498db" /> Alamat
          </Text>
          <TextInput
            style={[
              styles.input,
              styles.multilineInput,
              errors.address && styles.inputError,
            ]}
            placeholder="Masukkan alamat lengkap"
            placeholderTextColor="#95a5a6"
            value={address}
            onChangeText={text => {
              setAddress(text);
              if (errors.address) {
                setErrors({...errors, address: ''});
              }
            }}
            multiline
            numberOfLines={4}
          />
          {errors.address ? (
            <Text style={styles.errorText}>{errors.address}</Text>
          ) : null}
        </View>

        {/* Phone Number */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <Icon name="phone" size={18} color="#3498db" /> Nomor HP
          </Text>
          <TextInput
            style={[styles.input, errors.phone && styles.inputError]}
            placeholder="Contoh: 081234567890"
            placeholderTextColor="#95a5a6"
            value={phone}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
            maxLength={13}
          />
          {errors.phone ? (
            <Text style={styles.errorText}>{errors.phone}</Text>
          ) : null}
        </View>

        {/* Email */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            <Icon name="email" size={18} color="#3498db" /> Email (Opsional)
          </Text>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder="contoh@gmail.com"
            placeholderTextColor="#95a5a6"
            value={email}
            onChangeText={handleEmailChange}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {errors.email ? (
            <Text style={styles.errorText}>{errors.email}</Text>
          ) : (
            <Text style={styles.hintText}>
              Kosongkan untuk menggunakan format default: namanasabah@gmail.com
            </Text>
          )}
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={24} color="#3498db" />
          <Text style={styles.infoText}>
            Password default akan menggunakan nomor HP Nasabah
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            !isFormValid() && !isLoading && styles.submitButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={isLoading || !isFormValid()}>
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Icon name="save" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Simpan Data Nasabah</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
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
    padding: 25,
    marginTop: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    color: '#2c3e50',
    borderWidth: 1,
    borderColor: '#ddd',
    elevation: 2,
  },
  inputError: {
    borderColor: '#e74c3c',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 5,
  },
  hintText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 5,
    fontStyle: 'italic',
  },
  multilineInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 14,
    color: '#2c3e50',
    marginLeft: 10,
    flex: 1,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#27ae60',
    padding: 18,
    borderRadius: 10,
    elevation: 3,
    marginTop: 10,
  },
  submitButtonDisabled: {
    backgroundColor: '#95a5a6',
    elevation: 1,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});

export default AddScreen;
