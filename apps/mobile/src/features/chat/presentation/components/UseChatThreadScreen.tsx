import { useState, useCallback, useRef } from 'react';
import { View, FlatList } from 'react-native';
import { AppText } from '@esparex/mobile-ui';
import { useChatThread } from '../hooks/useChatThread';
import { useSendMessage } from '../hooks/useSendMessage';
import { useProfile } from '../../../user/presentation/hooks/useProfile';
import { MobileChatMessageReceipt } from './MobileChatMessageReceipt';
import type { IMessageDTO } from '@esparex/contracts';
import { formatAppTime } from '@esparex/shared';

export interface ChatThreadScreenProps {
  conversationId: string;
  currentUserId?: string;
  onBack?: () => void;
}

export function useChatThreadScreen({
  conversationId,
  currentUserId: currentUserIdProp,
  onBack,
}: ChatThreadScreenProps) {

  const { data: userProfile } = useProfile();
  const activeUserId = currentUserIdProp || userProfile?.id || '';
  const { data: messages, isError, refetch } = useChatThread(conversationId);
  const sendMessageMutation = useSendMessage();
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const handleSend = useCallback(() => {
    const trimmed = inputText.trim();
    if (!trimmed || sendMessageMutation.isPending) return;

    const currentText = trimmed;
    setInputText('');

    sendMessageMutation.mutate(
      { conversationId, text: currentText, senderId: activeUserId },
      {
        onSuccess: () => {
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        },
      }
    );
  }, [inputText, conversationId, activeUserId, sendMessageMutation]);

  const handleRetry = useCallback(
    (tempId: string, text: string) => {
      sendMessageMutation.mutate({
        conversationId,
        text,
        senderId: activeUserId,
        tempId,
      });
    },
    [conversationId, activeUserId, sendMessageMutation]
  );

  const renderMessageItem = useCallback(
    ({ item }: { item: IMessageDTO }) => {
      const isMine = item.senderId === activeUserId;
      const formattedTime = item.createdAt
        ? formatAppTime(item.createdAt, { hour: '2-digit', minute: '2-digit' })
        : '';

      if (item.isSystemMessage) {
        return (
          <View className="items-center my-2 px-4">
            <View className="bg-muted rounded-full px-3 py-1">
              <AppText variant="caption" className="text-foreground-secondary">
                {item.text}
              </AppText>
            </View>
          </View>
        );
      }

      return (
        <View className={`my-1.5 flex-row ${isMine ? 'justify-end' : 'justify-start'}`}>
          <View
            className={`max-w-[78%] rounded-2xl px-4 py-2.5 ${
              isMine
                ? 'bg-brand-600 rounded-tr-none text-white'
                : 'bg-muted rounded-tl-none'
            }`}
          >
            <AppText
              variant="body"
              className={isMine ? 'text-white font-medium' : 'text-foreground font-medium'}
            >
              {item.text}
            </AppText>
            <View className="flex-row items-center justify-end mt-1">
              {formattedTime ? (
                <AppText
                  variant="tiny"
                  className={isMine ? 'text-white font-medium' : 'text-foreground-secondary font-medium'}
                >
                  {formattedTime}
                </AppText>
              ) : null}
              <MobileChatMessageReceipt message={item} isMine={isMine} onRetry={handleRetry} />
            </View>
          </View>
        </View>
      );
    },
    [activeUserId, handleRetry]
  );

    return {
        onBack, messages, isError, refetch, sendMessageMutation, inputText, setInputText, flatListRef,
        handleSend, renderMessageItem,
    };
}
