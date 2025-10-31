import { FilePasteRule, PasteRule } from '@remirror/pm/dist-types/paste-rules';
import { ImageExtension } from 'remirror/extensions';

interface DocumentImagePastePreventExtensionProps {
    allowImagePaste?: boolean;
  }

export class DocumentImagePastePreventExtension extends ImageExtension {
    private allowImagePaste: boolean;
    constructor(props: DocumentImagePastePreventExtensionProps = {}) {
        super(props);
        this.allowImagePaste = props.allowImagePaste ?? true;
      }
    createPasteRules(): PasteRule[] {
      const [parentPasteRule] = super.createPasteRules();
        return [
            {
              type: 'file',
              regexp: /image/i,
              fileHandler: fileProps => {
                if (fileProps.type === 'paste' || fileProps.type === 'drop') {
                  if (!this.allowImagePaste) {
                    alert('Adding images using copy/paste is not supported. Please use "upload image" option.');
                    return true; // Prevent the paste operation
                  }
                }
                return (parentPasteRule as FilePasteRule).fileHandler(fileProps);
              },
            },
        ];
    }
}
