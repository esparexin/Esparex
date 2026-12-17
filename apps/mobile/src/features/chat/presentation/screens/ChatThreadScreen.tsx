import React from 'react';
import { View, FlatList, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Screen, Container, AppText, AppInput, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ErrorState } from '../../../common/components/ErrorState';
import { type ChatThreadScreenProps, useChatThreadScreen } from '../components/UseChatThreadScreen';

const QUICK_REPLIES = [
  'Is this still available?',
  "What's your best price?",
  'Where is the item located?',
  'Can you share more photos?',
];

export const ChatThreadScreen: React.FC<ChatThreadScreenProps> = (...args: Parameters<typeof useChatThreadScreen>) => {
    const chatThreadScreenState = useChatThreadScreen(...args);
    const {
        onBack, messages, isError, refetch, sendMessageMutation, inputText, setInputText, flatListRef,
        handleSend, renderMessageItem,
    } = chatThreadScreenState;

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container className="flex-1 bg-background">
        {/* Header */}
        <View className="flex-row items-center p-4 border-b border-border bg-card">
          {onBack && (
            <TouchableOpacity onPress={onBack} className="mr-3" accessibilityLabel="Back to chat list">
              <AppIcon name="ArrowLeft" size={20} color={base.brand[500]} />
            </TouchableOpacity>
          )}
          <AppText variant="h3" className="font-bold text-foreground flex-1">
            Chat Thread
          </AppText>
        </View>

        {/* Keyboard-aware Message Feed */}
        <KeyboardAvoidingView
          style={styles.kavContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <FlatList
            ref={flatListRef}
            data={messages || []}
            keyExtractor={(item) => item.tempId || item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            windowSize={10}
            maxToRenderPerBatch={10}
            initialNumToRender={15}
            removeClippedSubviews={true}
          />

          {/* Quick Reply Chips */}
          <View className="py-2 px-3 border-t border-border bg-card">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 8 }}
            >
              {QUICK_REPLIES.map((reply) => (
                <TouchableOpacity
                  key={reply}
                  onPress={() => setInputText(reply)}
                  className="bg-brand-50 px-3 py-1.5 rounded-full border border-brand-200"
                  accessibilityRole="button"
                  accessibilityLabel={`Quick reply: ${reply}`}
                >
                  <AppText variant="caption" className="text-brand-700 font-medium">
                    {reply}
                  </AppText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Input Composer */}
          <View className="flex-row items-center p-3 border-t border-border bg-card">
            <View className="flex-1 mr-2">
              <AppInput
                placeholder="Type a message..."
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={handleSend}
              />
            </View>
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || sendMessageMutation.isPending}
              className={`w-11 h-11 rounded-full items-center justify-center ${
                inputText.trim() ? 'bg-brand-600' : 'bg-muted'
              }`}
              accessibilityLabel="Send message"
            >
              <AppIcon name="Send" size={18} color={inputText.trim() ? base.white : base.slate[500]} />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kavContainer: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 20 },
});
