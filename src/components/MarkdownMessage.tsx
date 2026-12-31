import { Alert, Text, TouchableOpacity, View } from 'react-native';
import Markdown from 'react-native-markdown-display';
import * as Clipboard from 'expo-clipboard';

const markdownStyles = {
  body: { color: '#E5EAF2', fontSize: 15, lineHeight: 23 },
  heading1: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' as const, marginTop: 12 },
  heading2: { color: '#FFFFFF', fontSize: 19, fontWeight: '700' as const, marginTop: 10 },
  heading3: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' as const, marginTop: 8 },
  paragraph: { marginTop: 2, marginBottom: 9 },
  bullet_list: { marginBottom: 8 },
  ordered_list: { marginBottom: 8 },
  list_item: { marginBottom: 4 },
  strong: { color: '#FFFFFF', fontWeight: '700' as const },
  link: { color: '#83B6FF' },
  blockquote: {
    borderLeftColor: '#577BAA',
    backgroundColor: '#152337',
    color: '#B9C8DC',
    paddingHorizontal: 10,
  },
  code_inline: {
    color: '#C4E1FF',
    backgroundColor: '#172638',
    fontFamily: 'monospace',
    paddingHorizontal: 4,
  },
  fence: {
    color: '#D8E8FA',
    backgroundColor: '#0A111A',
    fontFamily: 'monospace',
  },
};

export default function MarkdownMessage({ content }: { content: string }) {
  const rules = {
    code_block: (node: { key: string; content: string }) => (
      <View
        key={node.key}
        style={{
          marginVertical: 8,
          padding: 12,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#2A3A50',
          backgroundColor: '#0A111A',
        }}
      >
        <Text selectable style={{ color: '#D8E8FA', fontFamily: 'monospace', fontSize: 13 }}>
          {node.content.trimEnd()}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={async () => {
            await Clipboard.setStringAsync(node.content);
            Alert.alert('Tersalin', 'Kode sudah disalin ke papan klip.');
          }}
          style={{ alignSelf: 'flex-end', marginTop: 10 }}
        >
          <Text style={{ color: '#91BCFF', fontSize: 12, fontWeight: '700' }}>Salin kode</Text>
        </TouchableOpacity>
      </View>
    ),
  };

  return <Markdown style={markdownStyles} rules={rules}>{content}</Markdown>;
}
