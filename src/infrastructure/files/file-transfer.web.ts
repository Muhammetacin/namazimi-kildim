import type { FileTransferPort } from '../../application/data-transfer';

/** Browser backup files: a local download and an <input type="file">. */
export function createFileTransfer(): FileTransferPort {
  return {
    async share(fileName, text) {
      const url = URL.createObjectURL(
        new Blob([text], { type: 'application/json' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    pick() {
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) resolve(null);
          else file.text().then(resolve, () => resolve(null));
        };
        input.oncancel = () => resolve(null);
        input.click();
      });
    },
  };
}
