import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';

const apiClient = axios.create({
  baseURL: 'http://192.168.1.8:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true', // Untuk ngrok
  },
});

// Tambahkan interceptor untuk token auth
apiClient.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

apiClient.interceptors.request.use(
  async config => {
    // Jika data adalah FormData, jangan set header Content-Type
    // Biarkan axios yang menangani boundary untuk FormData
    if (config.data instanceof FormData) {
      if (Platform.OS === 'android') {
        config.headers['Content-Type'] = 'multipart/form-data';
      } else {
        delete config.headers['Content-Type'];
      }
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

export default apiClient;
