import * as React from 'react'
import * as draftjs from 'draft-js';
import { IBinding, Binding, PropertyRoute, getSymbol } from '@framework/Reflection';
import HtmlEditor, { HtmlEditorProps, HtmlEditorController } from '@extensions/Signum.HtmlEditor/HtmlEditor';
import BasicCommandsPlugin from '@extensions/Signum.HtmlEditor/Plugins/BasicCommandsPlugin';
import { ErrorBoundary } from '@framework/Components';
import { TypeContext, ReadonlyBinding } from '@framework/Lines';
import LinksPlugin from '@extensions/Signum.HtmlEditor/Plugins/LinksPlugin';
import ListCommandsPlugin from '../../../Framework/Extensions/Signum.HtmlEditor/Plugins/ListCommandsPlugin';
import './HtmlViewer.css'

export default function HtmlViewer(p: { text: string; htmlAttributes?: React.HTMLAttributes<HTMLDivElement> }): React.JSX.Element {

  var binding = new ReadonlyBinding(p.text, "");

  return (
    <div className="html-viewer" >
      <ErrorBoundary>
        <HtmlEditor readOnly
          binding={binding}
          htmlAttributes={p.htmlAttributes}
          toolbarButtons={c => null}
          plugins={[
            new BasicCommandsPlugin(),
            new LinksPlugin(),
          ]} />
      </ErrorBoundary>
    </div>
  );
}
