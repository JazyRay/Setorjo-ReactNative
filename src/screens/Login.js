import React, {useState} from 'react';
import {
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  View,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/FontAwesome';
import Ionicons from 'react-native-vector-icons/Ionicons';
import apiClient from '../api/client';

const {width, height} = Dimensions.get('window');
const logo = require('../../assets/image/LOGO_SetorJo.png');

function LoginScreen({navigation}) {
  const [username, setUsername] = useState(''); // Ubah dari email ke username
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Cek apakah form valid (username dan password tidak kosong)
  const isFormValid = username.trim() !== '' && password.trim() !== '';

  const handleLoginPress = async () => {
    if (!isFormValid) {
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/api/login/', {
        username, // Ubah dari email ke username
        password,
      });

      if (!response.data.token || !response.data.role) {
        throw new Error('Respon tidak valid dari server');
      }

      const {
        token,
        role,
        user_id,
        email: userEmail,
        nama,
        nomor_rekening,
        total_penyetoran_kg,
      } = response.data;

      await AsyncStorage.multiSet([
        ['userToken', token],
        ['userRole', role],
        [
          'userData',
          JSON.stringify({
            id: user_id,
            email: userEmail,
            nama,
            nomor_rekening,
            total_penyetoran_kg,
          }),
        ],
      ]);

      navigation.replace(role === 'admin' ? 'Admin' : 'Nasabah');
    } catch (error) {
      console.error('Login error:', error.response?.data || error.message);
      Alert.alert(
        'Error',
        error.response?.data?.error ||
          'Login gagal! Periksa email/nomor HP dan password Anda.', // Update pesan error
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={['#f8f9fa', '#e9ecef']}
      style={styles.gradientContainer}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : null}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <Image source={logo} style={styles.logo} />
            <Text style={styles.welcomeText}>Selamat Datang</Text>
            <Text style={styles.subWelcomeText}>
              Masuk untuk mengakses akun Anda
            </Text>
          </View>

          <View style={styles.formContainer}>
            <View style={styles.inputContainer}>
              <Icon
                name="user"
                size={18} // Ganti ikon dari envelope ke user
                color="#7f8c8d"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Email atau Nomor HP"
                placeholderTextColor="#7f8c8d"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                keyboardType="default" // Biarkan default untuk menerima email dan nomor HP
              />
            </View>

            <View style={styles.inputContainer}>
              <Icon
                name="lock"
                size={20}
                color="#7f8c8d"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#7f8c8d"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}>
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#7f8c8d"
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.button, !isFormValid && styles.disabledButton]}
              onPress={handleLoginPress}
              disabled={!isFormValid || loading}>
              <LinearGradient
                colors={
                  isFormValid ? ['#3F7D58', '#2c3e50'] : ['#bdc3c7', '#95a5a6']
                }
                style={styles.buttonGradient}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}>
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>MASUK</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: height * 0.1,
    marginBottom: 30,
  },
  logo: {
    width: width * 0.8,
    height: width * 0.8 * 0.45,
    resizeMode: 'contain',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212529',
    marginTop: 20,
  },
  subWelcomeText: {
    fontSize: 18,
    color: '#495057',
    marginTop: 5,
  },
  formContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 25,
    borderRadius: 25,
    padding: 25,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 50,
    color: '#2c3e50',
    fontSize: 16,
  },
  eyeIcon: {
    padding: 10,
  },
  button: {
    borderRadius: 15,
    overflow: 'hidden',
    height: 50,
  },
  buttonGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.7,
  },
});

export default LoginScreen;
