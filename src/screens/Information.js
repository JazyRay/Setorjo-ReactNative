import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Modal,
  Pressable,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import apiClient from '../api/client';

const InformationScreen = () => {
  const navigation = useNavigation();
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [contentModalVisible, setContentModalVisible] = useState(false);
  const [selectedNews, setSelectedNews] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
  });
  const [editMode, setEditMode] = useState(false);
  const [currentNewsId, setCurrentNewsId] = useState(null);

  const loadNews = async () => {
    try {
      const response = await apiClient.get('/api/admin/news/');
      setNews(response.data);
    } catch (error) {
      console.error('Error loading news:', error);
      Alert.alert('Error', 'Gagal memuat berita');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNews();
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', loadNews);
    return unsubscribe;
  }, [navigation]);

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Judul berita tidak boleh kosong');
      return;
    }

    if (!formData.content.trim()) {
      Alert.alert('Error', 'Konten berita tidak boleh kosong');
      return;
    }

    try {
      setLoading(true);

      let response;
      if (editMode) {
        response = await apiClient.put(
          `/api/admin/news/${currentNewsId}/`,
          formData,
        );
      } else {
        response = await apiClient.post('/api/admin/news/', formData);
      }

      if (response.status >= 200 && response.status < 300) {
        setModalVisible(false);
        resetForm();
        loadNews();
        Alert.alert(
          'Sukses',
          editMode
            ? 'Berita berhasil diperbarui'
            : 'Berita berhasil ditambahkan',
        );
      } else {
        throw new Error(response.data?.message || 'Terjadi kesalahan');
      }
    } catch (error) {
      console.error(
        'Error submitting news:',
        error.response?.data || error.message,
      );
      Alert.alert('Error', 'Gagal menyimpan berita');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = item => {
    setEditMode(true);
    setCurrentNewsId(item.id);
    setFormData({
      title: item.title,
      content: item.content,
    });
    setModalVisible(true);
  };

  const handleDelete = async id => {
    Alert.alert(
      'Konfirmasi',
      'Apakah Anda yakin ingin menghapus berita ini?',
      [
        {
          text: 'Batal',
          style: 'cancel',
        },
        {
          text: 'Hapus',
          onPress: async () => {
            try {
              await apiClient.delete(`/api/admin/news/${id}/`);
              loadNews();
              Alert.alert('Sukses', 'Berita berhasil dihapus');
            } catch (error) {
              console.error('Error deleting news:', error);
              Alert.alert('Error', 'Gagal menghapus berita');
            }
          },
        },
      ],
      {cancelable: false},
    );
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
    });
    setEditMode(false);
    setCurrentNewsId(null);
  };

  const showNewsContent = item => {
    setSelectedNews(item);
    setContentModalVisible(true);
  };

  const renderNewsItem = ({item}) => (
    <TouchableOpacity
      style={styles.newsCard}
      onPress={() => showNewsContent(item)}>
      <View style={styles.newsContent}>
        <Text style={styles.newsTitle}>{item.title}</Text>
        <Text style={styles.newsDate}>
          {item.created_at_formatted} oleh {item.created_by_name}
        </Text>
        <Text style={styles.newsText} numberOfLines={3}>
          {item.content}
        </Text>
        <View style={styles.newsActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleEdit(item)}>
            <Icon name="create-outline" size={20} color="#3498db" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDelete(item.id)}>
            <Icon name="trash-outline" size={20} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3F7D58" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#3F7D58', '#2c3e50']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerButton}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Kelola Berita</Text>
        <View style={styles.headerButton} />
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3F7D58']}
          />
        }>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}>
          <LinearGradient
            colors={['#3F7D58', '#4ec992']}
            style={styles.addButtonGradient}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}>
            <Icon name="add" size={24} color="#fff" />
            <Text style={styles.addButtonText}>Tambah Berita</Text>
          </LinearGradient>
        </TouchableOpacity>

        {news.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon name="newspaper-outline" size={50} color="#bdc3c7" />
            <Text style={styles.emptyText}>Belum ada berita</Text>
          </View>
        ) : (
          <FlatList
            data={news}
            keyExtractor={item => item.id.toString()}
            renderItem={renderNewsItem}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      {/* Modal for Add/Edit News */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => {
          setModalVisible(false);
          resetForm();
        }}>
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={['#3F7D58', '#2c3e50']}
            style={styles.modalHeader}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}>
            <TouchableOpacity
              onPress={() => {
                setModalVisible(false);
                resetForm();
              }}
              style={styles.headerButton}>
              <Icon name="close" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editMode ? 'Edit Berita' : 'Tambah Berita'}
            </Text>
            <View style={styles.headerButton} />
          </LinearGradient>

          <ScrollView
            style={styles.modalContent}
            keyboardShouldPersistTaps="handled">
            <TextInput
              style={styles.input}
              placeholder="Judul Berita*"
              placeholderTextColor="#95a5a6"
              value={formData.title}
              onChangeText={text => setFormData({...formData, title: text})}
              maxLength={200}
            />

            <TextInput
              style={[styles.input, styles.contentInput]}
              placeholder="Konten Berita*"
              placeholderTextColor="#95a5a6"
              multiline
              value={formData.content}
              onChangeText={text => setFormData({...formData, content: text})}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                loading && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}>
              <LinearGradient
                colors={['#3F7D58', '#4ec992']}
                style={styles.submitButtonGradient}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}>
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>
                    {editMode ? 'Perbarui Berita' : 'Simpan Berita'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal for News Content */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={contentModalVisible}
        onRequestClose={() => setContentModalVisible(false)}>
        <View style={styles.centeredView}>
          <View style={styles.contentModalView}>
            {selectedNews && (
              <>
                <Text style={styles.contentModalTitle}>
                  {selectedNews.title}
                </Text>
                <Text style={styles.contentModalDate}>
                  {selectedNews.created_at_formatted} oleh{' '}
                  {selectedNews.created_by_name}
                </Text>
                <ScrollView style={styles.contentModalScroll}>
                  <Text style={styles.contentModalText}>
                    {selectedNews.content}
                  </Text>
                </ScrollView>
                <Pressable
                  style={styles.contentModalCloseButton}
                  onPress={() => setContentModalVisible(false)}>
                  <Text style={styles.contentModalCloseButtonText}>Tutup</Text>
                </Pressable>
              </>
            )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 5,
  },
  headerButton: {
    width: 40,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 30,
  },
  addButton: {
    marginBottom: 20,
    borderRadius: 10,
    overflow: 'hidden',
  },
  addButtonGradient: {
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 10,
  },
  newsCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 15,
    elevation: 2,
    overflow: 'hidden',
    padding: 15,
  },
  newsContent: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  newsDate: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 10,
  },
  newsText: {
    fontSize: 14,
    color: '#34495e',
    marginBottom: 15,
  },
  newsActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    padding: 8,
    marginLeft: 10,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalContent: {
    padding: 20,
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    color: '#2c3e50',
  },
  contentInput: {
    minHeight: 150,
  },
  submitButton: {
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 10,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonGradient: {
    padding: 15,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Styles for content modal
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  contentModalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  contentModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
  },
  contentModalDate: {
    fontSize: 12,
    color: '#7f8c8d',
    marginBottom: 15,
  },
  contentModalScroll: {
    marginBottom: 15,
  },
  contentModalText: {
    fontSize: 16,
    color: '#34495e',
    lineHeight: 24,
  },
  contentModalCloseButton: {
    backgroundColor: '#3F7D58',
    borderRadius: 5,
    padding: 10,
    elevation: 2,
    alignSelf: 'flex-end',
  },
  contentModalCloseButtonText: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default InformationScreen;
