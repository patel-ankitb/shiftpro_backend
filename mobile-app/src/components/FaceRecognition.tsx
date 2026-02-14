import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import * as FaceDetector from 'expo-face-detector';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

interface FaceRecognitionProps {
  onFaceDetected: (faceData: string) => void;
  onCancel: () => void;
  mode: 'recognition' | 'registration';
  title?: string;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const FaceRecognition: React.FC<FaceRecognitionProps> = ({
  onFaceDetected,
  onCancel,
  mode,
  title = 'Face Recognition'
}) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const cameraRef = useRef<Camera>(null);
  const detectionTimeout = useRef<NodeJS.Timeout>();

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0 && faceDetected) {
      captureFace();
    }
  }, [countdown, faceDetected]);

  const handleFacesDetected = ({ faces }: { faces: FaceDetector.FaceFeature[] }) => {
    if (faces.length === 1 && !isDetecting) {
      const face = faces[0];
      
      // Check if face is well-positioned and clear
      if (face.smilingProbability !== undefined && 
          face.leftEyeOpenProbability !== undefined && 
          face.rightEyeOpenProbability !== undefined) {
        
        const faceQuality = (
          (face.leftEyeOpenProbability + face.rightEyeOpenProbability) / 2
        );
        
        if (faceQuality > 0.8) { // Both eyes open with good confidence
          if (!faceDetected) {
            setFaceDetected(true);
            setCountdown(3); // 3 second countdown
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        }
      }
    } else if (faces.length !== 1) {
      setFaceDetected(false);
      setCountdown(0);
      if (detectionTimeout.current) {
        clearTimeout(detectionTimeout.current);
      }
    }
  };

  const captureFace = async () => {
    if (cameraRef.current && !isDetecting) {
      setIsDetecting(true);
      
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: true,
          skipProcessing: true,
        });

        if (photo.base64) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onFaceDetected(photo.base64);
        } else {
          throw new Error('Failed to capture face data');
        }
      } catch (error) {
        console.error('Face capture error:', error);
        Alert.alert('Error', 'Failed to capture face. Please try again.');
        setIsDetecting(false);
        setFaceDetected(false);
      }
    }
  };

  const handleCancel = () => {
    if (detectionTimeout.current) {
      clearTimeout(detectionTimeout.current);
    }
    onCancel();
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Ionicons name="camera-off" size={64} color="#ef4444" />
        <Text style={styles.message}>Camera access is required for face recognition</Text>
        <TouchableOpacity style={styles.button} onPress={handleCancel}>
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
          <Ionicons name="close" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          type={CameraType.front}
          onFacesDetected={handleFacesDetected}
          faceDetectorSettings={{
            mode: FaceDetector.FaceDetectorMode.fast,
            detectLandmarks: FaceDetector.FaceDetectorLandmarks.none,
            runClassifications: FaceDetector.FaceDetectorClassifications.all,
            minDetectionInterval: 100,
            tracking: true,
          }}
        />
        
        {/* Face detection overlay */}
        <View style={styles.overlay}>
          <View style={styles.faceFrame} />
          
          {faceDetected && countdown > 0 && (
            <View style={styles.countdownContainer}>
              <Text style={styles.countdown}>{countdown}</Text>
            </View>
          )}
          
          {isDetecting && (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color="#ffffff" />
              <Text style={styles.processingText}>Processing...</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.instructions}>
        <Text style={styles.instructionText}>
          {faceDetected
            ? countdown > 0
              ? `Hold still... ${countdown}`
              : 'Processing face data...'
            : mode === 'registration'
            ? 'Position your face in the frame to register'
            : 'Position your face in the frame to authenticate'
          }
        </Text>
        
        <View style={styles.tips}>
          <Text style={styles.tipText}>• Look directly at the camera</Text>
          <Text style={styles.tipText}>• Keep your face well-lit</Text>
          <Text style={styles.tipText}>• Remove glasses if possible</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#2563eb',
    paddingTop: 50,
  },
  cancelButton: {
    padding: 5,
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 34,
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceFrame: {
    width: 250,
    height: 300,
    borderRadius: 125,
    borderWidth: 3,
    borderColor: '#ffffff',
    borderStyle: 'dashed',
  },
  countdownContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -30 }],
    backgroundColor: 'rgba(37, 99, 235, 0.8)',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countdown: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  processingContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -50 }, { translateY: -50 }],
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  processingText: {
    color: '#ffffff',
    fontSize: 16,
    marginTop: 10,
  },
  instructions: {
    backgroundColor: '#1f2937',
    padding: 20,
    paddingBottom: 40,
  },
  instructionText: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 15,
    fontWeight: '500',
  },
  tips: {
    marginTop: 10,
  },
  tipText: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 5,
  },
  message: {
    color: '#ffffff',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
  button: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 20,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default FaceRecognition;