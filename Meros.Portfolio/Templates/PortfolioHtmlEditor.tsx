import * as React from 'react'
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { TypeContext, ReadonlyBinding } from '@framework/Lines';
import { ErrorBoundary } from '@framework/Components';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { LexicalEditor } from "lexical";
import { LinkExtension } from '@extensions/Signum.HtmlEditor/Extensions/LinkExtension';

export default function PortfolioHtmlEditor(p: {
  ctx: TypeContext<string | undefined | null>;
  readonly?: boolean
  innerRef?: React.Ref<LexicalEditor>;
  placeholder?: React.ReactNode;
  labelIcon?: React.ReactNode;
}): React.JSX.Element {


  return (
    <ErrorBoundary>
      <HtmlEditorLine ctx={p.ctx} readOnly={p.readonly} innerRef={p.innerRef} labelIcon={p.labelIcon}  placeholder={p.placeholder} plugins={[
        new LinkExtension(),
      ]} />
    </ErrorBoundary>
  );
}

export function PortfolioHtmlViewer(p: { text: string; htmlAttributes?: React.HTMLAttributes<HTMLDivElement> }): React.JSX.Element {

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
        ]} />
      </ErrorBoundary>
    </div>
  );
}

