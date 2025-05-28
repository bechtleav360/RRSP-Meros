import * as React from 'react'
import { TypeContext, AutoLine, FormGroup, FormControlReadonly } from '@framework/Lines'
import { SalaryRangeEntity } from '../Meros.Career';
import { ErrorBoundary } from '@framework/Components';
import { getTimeMachineIcon } from '@framework/Lines/TimeMachineIcon';
import HtmlEditor from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { BlockStyleButton, InlineStyleButton, Separator } from '@extensions/Signum.HtmlEditor/HtmlEditorButtons';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';
import { HtmlEditorController } from '@extensions/Signum.HtmlEditor/HtmlEditorController';
import { isListActive } from '@extensions/Signum.HtmlEditor/Utils/node';
import { formatList } from '@extensions/Signum.HtmlEditor/Utils/format';

export default function SalaryRange(p: { ctx: TypeContext<SalaryRangeEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  const forceUpdate = useForceUpdate();

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <FormGroup label={SalaryRangeEntity.niceName()} ctx={ctx}>
            {id => <FormControlReadonly id={id} ctx={ctx}>{ctx.value.id}</FormControlReadonly>}
          </FormGroup>
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.minSalary)} />
          <AutoLine ctx={ctx.subCtx(s => s.maxSalary)} />
        </div>
      </div>
    </div>
  );
}

export function SimpleHtmlEditor(p: { ctx: TypeContext<string | null>, htmlEditorRef?: React.Ref<HtmlEditorController>; mandatory?: boolean }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  return (
    <ErrorBoundary>
      <FormGroup ctx={p.ctx} label={p.ctx.propertyRoute!.member!.niceName}>
        {div => <div className={classes("html-editor-line")}>
          {getTimeMachineIcon({ ctx: p.ctx })}
          <HtmlEditor
            mandatory={(p.mandatory ?? p.ctx.propertyRoute?.member?.required)}
            onEditorBlur={forceUpdate}
            binding={p.ctx.binding}
            ref={p.htmlEditorRef}
            toolbarButtons={(c: HtmlEditorController) => <div className="sf-draft-toolbar">
              <InlineStyleButton controller={c} style="bold" icon="bold" title="Bold (Ctrl + B)" />
              <InlineStyleButton controller={c} style="italic" icon="italic" title="Italic (Ctrl + I)" />
              <InlineStyleButton controller={c} style="underline" icon="underline" title="Underline (Ctrl + U)" />
              <InlineStyleButton controller={c} style="code" icon="code" title="Code" />
              <Separator />
              <BlockStyleButton controller={c} blockType="ul" icon="list-ul" title="Unordered list" isActiveFn={isListActive} onClick={(editor) => formatList(editor, "ul")} />
              <BlockStyleButton controller={c} blockType="ol" icon="list-ol" title="Ordered list" isActiveFn={isListActive} onClick={(editor) => formatList(editor, "ol")} />
              {c.extraButtons()}
            </div>}
            {...p}
          />
        </div>}
      </FormGroup>
    </ErrorBoundary>
  );
}
