import { authNameSchema } from '@esparex/contracts';
import { navigate } from '../../../navigation/navigationRef';
import { ROUTES } from '../../../navigation/routes';
import { useOtpEntry } from './useOtpEntry';

export function useOtpVerification(otpEntryState: ReturnType<typeof useOtpEntry>) {
    const {
        navigation, mobile, isNewUser, code, name, loading, setLoading, resending, setResending,
        setError, triggerShake, verifyOtp, sendOtp, secondsLeft, resetTimer,
    } = otpEntryState;

  const handleResend = async () => {
    if (secondsLeft > 0 || resending || !mobile) return;
    setResending(true);
    setError(null);
    try {
      const res = await sendOtp(mobile);
      if (res.success) {
        resetTimer();
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string; message?: string }; status?: number } };
      const status = axiosErr?.response?.status;
      const apiError = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message;
      if (status === 423) {
        setError('Too many invalid attempts. Account temporarily locked.');
      } else if (status === 429) {
        setError('Too many OTP requests. Please wait before retrying.');
      } else {
        setError(apiError || 'Failed to resend OTP. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async () => {
    if (!mobile || code.length !== 6) {
      triggerShake();
      return;
    }
    if (isNewUser) {
      const nameValidation = authNameSchema.safeParse(name.trim());
      if (!nameValidation.success) {
        const errorMsg = nameValidation.error.issues[0]?.message || 'Please enter a valid full name';
        setError(errorMsg);
        triggerShake();
        return;
      }
    }

    setLoading(true);
    setError(null);

    try {
      await verifyOtp(mobile, code, isNewUser ? name.trim() : undefined);
      const parentNav = navigation.getParent();
      if (parentNav?.canGoBack()) {
        parentNav.goBack();
      } else {
        navigate(ROUTES.MAIN_STACK);
      }
    } catch (err: unknown) {
      triggerShake();
      const axiosErr = err as { response?: { data?: { error?: string; message?: string; details?: { attemptsLeft?: number; lockUntil?: string } }; status?: number } };
      const apiError = axiosErr?.response?.data?.error || axiosErr?.response?.data?.message;
      const details = axiosErr?.response?.data?.details;
      const status = axiosErr?.response?.status;

      if (status === 423) {
        setError('Too many invalid attempts. Account temporarily locked.');
      } else if (status === 429) {
        setError('Too many verification attempts. Please wait before retrying.');
      } else if (details?.attemptsLeft !== undefined && details.attemptsLeft > 0) {
        setError(`Invalid OTP. ${details.attemptsLeft} attempt(s) remaining.`);
      } else if (apiError) {
        setError(apiError);
      } else {
        setError('Verification failed. Please check the code and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const isNameValid = !isNewUser || authNameSchema.safeParse(name.trim()).success;
  const isSubmitDisabled =
    code.length !== 6 ||
    !isNameValid ||
    loading;

    return { handleResend, handleVerify, isSubmitDisabled };
}
