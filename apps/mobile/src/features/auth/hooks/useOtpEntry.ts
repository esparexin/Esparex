import { useState, useEffect, useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { OTP_RESEND_COOLDOWN_SECONDS } from '@esparex/contracts';
import { useAuth } from '../../../providers/AuthProvider';
import { navigate } from '../../../navigation/navigationRef';
import { AuthStackParamList, ROUTES } from '../../../navigation/routes';
import { useOtpTimer } from './useOtpTimer';
import { useShakeAnimation } from './useShakeAnimation';

const RESEND_COOLDOWN_SECONDS = OTP_RESEND_COOLDOWN_SECONDS;

export function useOtpEntry() {

  const navigation = useNavigation();
  const route = useRoute<RouteProp<AuthStackParamList, typeof ROUTES.OTP>>();
  const mobile = route.params?.mobile || '';
  const isNewUser = Boolean(route.params?.isNewUser);
  const initialName = route.params?.name || '';

  const [code, setCode] = useState('');
  const [name, setName] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { shakeAnim, triggerShake } = useShakeAnimation();
  const { verifyOtp, sendOtp, cancelOtp } = useAuth();
  const { secondsLeft, formattedTimer, resetTimer } = useOtpTimer(RESEND_COOLDOWN_SECONDS);

  // Handle complete modal dismissal
  const handleDismiss = useCallback(() => {
    if (mobile) {
      void cancelOtp(mobile);
    }
    const parentNav = navigation.getParent();
    if (parentNav?.canGoBack()) {
      parentNav.goBack();
    } else {
      navigate(ROUTES.MAIN_STACK);
    }
  }, [mobile, cancelOtp, navigation]);

  // Handle Number Change / Cancellation (navigate back to Login)
  const handleChangeNumber = useCallback(async () => {
    if (mobile) {
      void cancelOtp(mobile);
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigate(ROUTES.AUTH_STACK, { screen: ROUTES.LOGIN });
    }
  }, [mobile, cancelOtp, navigation]);

  // Android Hardware Back Handler
  useEffect(() => {
    const onBackPress = () => {
      void handleChangeNumber();
      return true;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [handleChangeNumber]);

  const handleCodeChange = (text: string) => {
    const match = text.match(/\b\d{6}\b/);
    const digitsOnly = match ? match[0] : text.replace(/\D/g, '').slice(0, 6);
    setCode(digitsOnly);
    if (error) setError(null);
  };

    return {
        navigation, mobile, isNewUser, code, name, setName, loading, setLoading, resending,
        setResending, error, setError, shakeAnim, triggerShake, verifyOtp, sendOtp, secondsLeft,
        formattedTimer, resetTimer, handleDismiss, handleChangeNumber, handleCodeChange,
    };
}
