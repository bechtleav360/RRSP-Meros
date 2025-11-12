import * as React from 'react'
import { PropertyRoute, getSymbol } from '@framework/Reflection';
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { toFileEntity } from '@extensions/Signum.Files/Components/FileUploader';
import { AttachmentEntity } from '../Meros.Tasks';
import { ModifiableEntity } from '@framework/Signum.Entities';
import { FilePathEmbedded, FileTypeSymbol, IFile } from '@extensions/Signum.Files/Signum.Files';
import { FileImage, ImageModal } from '@extensions/Signum.Files/Files';
import { TypeContext, ReadonlyBinding } from '@framework/Lines';
import { ErrorBoundary } from '@framework/Components';
import "./Task.css"
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { LexicalEditor } from "lexical";
import { BasicCommandsExtensions } from '@extensions/Signum.HtmlEditor/Extensions/BasicCommandsExtension';
import { LinkExtension } from '@extensions/Signum.HtmlEditor/Extensions/LinkExtension';
import { ImageExtension } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension';
import { ListExtension } from '@extensions/Signum.HtmlEditor/Extensions/ListExtension';
import { ImageHandlerBase, ImageInfo } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension/ImageHandlerBase';
import { ImageNodeBase } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension/ImageNodeBase';

export default function TaskHtmlEditor(p: {
  ctx: TypeContext<string | undefined | null>;
  readonly?: boolean
  innerRef?: React.Ref<LexicalEditor>;
}): React.JSX.Element {

  return (
    <ErrorBoundary>
      <HtmlEditorLine ctx={p.ctx} readOnly={p.readonly} innerRef={p.innerRef} plugins={[
        new LinkExtension(),
        new ImageExtension(TaskImageNode)
      ]} />
    </ErrorBoundary>
  );
}

export function TaskHtmlViewer(p: { text: string; htmlAttributes?: React.HTMLAttributes<HTMLDivElement> }): React.JSX.Element {

  var binding = new ReadonlyBinding(p.text, "");

  return (
    <div className="html-viewer" >
      <ErrorBoundary>
        <HtmlEditor readOnly
          binding={binding}
          htmlAttributes={p.htmlAttributes}
          small
          plugins={[
            new LinkExtension(),
            new ImageExtension(TaskImageNode)
        ]} />
      </ErrorBoundary>
    </div>
  );
}



export class TaskImageConverter implements ImageHandlerBase {

  pr: PropertyRoute;
  constructor() {
    this.pr = AttachmentEntity.propertyRouteAssert(a => a.file);
  }

  toElement(val: ImageInfo): HTMLElement | undefined {

    const img = document.createElement("img");
    if (val.binaryFile) {
      img.setAttribute("data-binary-file", val.binaryFile);
      img.setAttribute("data-file-name", val.fileName || "");
      return img;
    }

    if (val.imageId) {
      img.setAttribute("data-attachment-id", val.imageId);
      return img;
    }
  }

  uploadData(blob: Blob): Promise<ImageInfo> {
    
    var file = blob instanceof File ? blob :
      new File([blob], "pastedImage." + blob.type.after("/"));

    return toFileEntity(file, {
      type: FilePathEmbedded, accept: "image/*",
      maxSizeInBytes: this.pr.member!.defaultFileTypeInfo!.maxSizeInBytes ?? undefined
    })
      .then(att => ({
        binaryFile: att.binaryFile ?? undefined,
        fileName: att.fileName ?? undefined
      }));
  }

  renderImage(info: ImageInfo): React.ReactElement<any, string | ((props: any) => React.ReactElement<any, string | any | (new (props: any) => React.Component<any, any, any>)> | null) | (new (props: any) => React.Component<any, any, any>)> {

    var fp = FilePathEmbedded.New({
      binaryFile: info.binaryFile,
      entityId: info.imageId,
      mListRowId: null,
      fileType: getSymbol(FileTypeSymbol, this.pr.member!.defaultFileTypeInfo!.key),
      rootType: this.pr.findRootType().name,
      propertyRoute: this.pr.propertyPath()
    });

    if (fp.entityId == null && fp.binaryFile == null)
      return <div className="alert alert-danger">{JSON.stringify(info)}</div>;

    return <FileImage file={fp} className="mw-100" onClick={e => ImageModal.show(fp as IFile & ModifiableEntity, e)} />;
  }

  fromElement(element: HTMLDivElement): ImageInfo | undefined {

    if (element.tagName == "IMG") {
      return {
        binaryFile: element.dataset["binaryFile"],
        fileName: element.dataset["fileName"],
        imageId: element.dataset["attachmentId"],
      };
    }

    return undefined;
  }
}

export class TaskImageNode extends ImageNodeBase {
  static {
    this.converter = new TaskImageConverter();
    this.dataImageIdAttribute = "data-attachment-id";
  }

  static getType(): string {
    return "task-image";
  }

  static clone(node: TaskImageNode): TaskImageNode {
    return new TaskImageNode(node.imageInfo, node.__key);
  }

  static importJSON(serializedNode: ImageInfo): TaskImageNode {
    return new TaskImageNode(serializedNode);
  }
}
