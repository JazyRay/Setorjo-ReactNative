import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Share,
  Alert,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';

const NewsDetailScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const {news} = route.params;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${news.title}\n\n${news.content.substring(
          0,
          100,
        )}...\n\nDownload aplikasi SetorJo untuk info lengkap!`,
        title: news.title,
      });
    } catch (error) {
      console.error('Error sharing news:', error);
      Alert.alert('Error', 'Gagal membagikan berita');
    }
  };

  const formatContentWithLineBreaks = content => {
    return content.split('\n').map((paragraph, index) => (
      <Text key={index} style={styles.paragraph}>
        {paragraph}
        {'\n'}
      </Text>
    ));
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#3F7D58', '#2c3e50']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Berita</Text>
        <TouchableOpacity
          onPress={handleShare}
          style={styles.shareButton}
          activeOpacity={0.7}>
          <Icon name="share-social" size={20} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        <View style={styles.newsContent}>
          <Text style={styles.newsTitle}>{news.title}</Text>

          <View style={styles.metaContainer}>
            <View style={styles.metaItem}>
              <Icon name="person-outline" size={14} color="#7f8c8d" />
              <Text style={styles.metaText}>{news.created_by_name}</Text>
            </View>

            <View style={styles.metaItem}>
              <Icon name="calendar-outline" size={14} color="#7f8c8d" />
              <Text style={styles.metaText}>{news.created_at_formatted}</Text>
            </View>
          </View>

          <View style={styles.contentText}>
            {formatContentWithLineBreaks(news.content)}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 15,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    padding: 5,
    borderRadius: 20,
  },
  shareButton: {
    padding: 5,
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  contentContainer: {
    paddingBottom: 30,
  },
  newsContent: {
    padding: 20,
  },
  newsTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
    lineHeight: 28,
  },
  metaContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    marginBottom: 5,
  },
  metaText: {
    fontSize: 13,
    color: '#7f8c8d',
    marginLeft: 5,
  },
  contentText: {
    marginTop: 10,
  },
  paragraph: {
    fontSize: 16,
    color: '#34495e',
    lineHeight: 24,
    marginBottom: 16,
  },
});

export default NewsDetailScreen;
