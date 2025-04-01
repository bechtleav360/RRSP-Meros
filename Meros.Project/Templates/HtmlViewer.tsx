import * as React from 'react'
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { ErrorBoundary } from '@framework/Components';
import { ReadonlyBinding } from '@framework/Lines';
import { BasicCommandsExtensions } from '@extensions/Signum.HtmlEditor/Extensions/BasicCommandsExtension';
import { AutoLinkExtension } from '@extensions/Signum.HtmlEditor/Extensions/LinkExtension/AutoLinkExtension';
import './HtmlViewer.css'

export default function HtmlViewer(p: { text: string; htmlAttributes?: React.HTMLAttributes<HTMLDivElement> }): React.JSX.Element {

  var binding = new ReadonlyBinding(p.text, "");

  return (
    <div className="html-viewer" >
      <ErrorBoundary>
        <HtmlEditor
          readOnly
          binding={binding}
          htmlAttributes={p.htmlAttributes}
          toolbarButtons={c => null}
          plugins={[
            new AutoLinkExtension(),
          ]} />
      </ErrorBoundary>
    </div>
  );
}
