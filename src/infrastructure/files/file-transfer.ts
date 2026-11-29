import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { FileTransferPort } from '../../application/data-transfer';

/**
 * Native backup files: written to the cache directory and offered through
 * the system share sheet; import reads a picked copy. Nothing is uploaded.
 */
export function createFileTransfer(): FileTransferPort {
  return {
    async share(fileName, text) {
      const file = new File(Paths.cache, fileName);
      if (file.exists) file.delete();
      file.create();
      file.write(text);
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        UTI: 'public.json',
        dialogTitle: fileName,
      });
    },
    async pick() {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets[0]) return null;
      const picked = new File(result.assets[0].uri);
      try {
        return await picked.text();
      } finally {
        if (picked.exists) picked.delete();
      }
    },
  };
}
