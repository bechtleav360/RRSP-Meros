import * as React from 'react'
import { IBinding, Binding, PropertyRoute, getSymbol } from '@framework/Reflection';
import '@extensions/Signum.HtmlEditor/HtmlEditor.css'
import HtmlEditor, { HtmlEditorProps } from '@extensions/Signum.HtmlEditor/HtmlEditor';

import { FilePathEmbedded, FileTypeSymbol } from '@extensions/Signum.Files/Signum.Files';
import { FileImage } from '@extensions/Signum.Files/Files';
import { TypeContext, ReadonlyBinding } from '@framework/Lines';
import { ErrorBoundary } from '@framework/Components';
import "./Videos.css"
import { toFileEntity } from '@extensions/Signum.Files/Components/FileUploader';
import { LexicalEditor } from "lexical";
import { LinkExtension } from '@extensions/Signum.HtmlEditor/Extensions/LinkExtension';
import { ImageExtension } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension';
import { ImageHandlerBase, ImageInfo } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension/ImageHandlerBase';
import { ImageNodeBase } from '@extensions/Signum.HtmlEditor/Extensions/ImageExtension/ImageNodeBase';
import { DocumentationImageEntity } from '../Meros.Videos';

export function CustomHtmlEditor(p: {
  ctx: TypeContext<string | undefined | null>;
  mandatory?: boolean;
  innerRef?: React.Ref<LexicalEditor>;
}): React.JSX.Element {

  return (
    <ErrorBoundary>
      <HtmlEditor binding={p.ctx.binding} readOnly={p.ctx.readOnly} innerRef={p.innerRef} mandatory={p.ctx.propertyRoute?.member?.required} plugins={[
        new LinkExtension(),
        new ImageExtension(VideoImageNode)
      ]} />
    </ErrorBoundary>
  );
}

export function CustomHtmlViewer(p: { text: string; }): React.JSX.Element {

  var binding = new ReadonlyBinding(p.text, "");

  return (
    <div className="html-viewer" >
      <ErrorBoundary>
        <HtmlEditor readOnly binding={binding} small plugins={[
          new LinkExtension(),
          new ImageExtension(VideoImageNode)
        ]} />
      </ErrorBoundary>
    </div>
  );
}



export class VideoImageHandler implements ImageHandlerBase {

  pr: PropertyRoute = DocumentationImageEntity.propertyRouteAssert(a => a.file);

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

    return <FileImage file={fp} />;
  }

  toHtml(val: ImageInfo): string | undefined {
    if (val.binaryFile)
      return `<img data-binary-file="${val.binaryFile}" data-file-name="${val.fileName}" alt="" />`;

    if (val.imageId)
      return `<img data-inlineimage-id="${val.imageId}" alt="" />`;

    return undefined;
  }

  fromElement(element: HTMLDivElement): ImageInfo | undefined {
    if (element.tagName == "IMG") {
      return {
        binaryFile: element.dataset["binaryFile"],
        fileName: element.dataset["fileName"],
        imageId: element.dataset["inlineimageId"],
      };
    }

    return undefined;
  }
}


export class VideoImageNode extends ImageNodeBase {

  static {
    this.converter = new VideoImageHandler();
    this.dataImageIdAttribute = "data-inlineimage-id";
  }

  static getType(): string {
    return "video-image";
  }

  static clone(node: VideoImageNode): VideoImageNode {
    return new VideoImageNode(node.imageInfo, node.__key);
  }

  static importJSON(serializedNode: ImageInfo): VideoImageNode {
    return new VideoImageNode(serializedNode);
  }
}

