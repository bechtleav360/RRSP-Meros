import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SalaryRangeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { ErrorBoundary } from '@framework/Components';
import { getTimeMachineIcon } from '@framework/Lines/TimeMachineIcon';
import ListCommandsPlugin from '@extensions/Signum.HtmlEditor/Plugins/ListCommandsPlugin';
import BasicCommandsPlugin from '@extensions/Signum.HtmlEditor/Plugins/BasicCommandsPlugin';
import HtmlEditor, { HtmlEditorController } from '@extensions/Signum.HtmlEditor/HtmlEditor';
import { BlockStyleButton, InlineStyleButton, Separator } from '@extensions/Signum.HtmlEditor/HtmlEditorButtons';
import { classes } from '@framework/Globals';
import { useForceUpdate } from '@framework/Hooks';

export default function SalaryRange(p: { ctx: TypeContext<SalaryRangeEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });


  return (
    <div>


      <div className="row">
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(s => s.level)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(s => s.minSalary)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(s => s.maxSalary)} />
        </div>
        <div className="col-sm-2">
          <AutoLine ctx={ctx.subCtx(s => s.positionNamePattern)} />
        </div>
      </div>

      <div className="row">
        <div className="col">
          <SimpleHtmlEditor ctx={ctx.subCtx(a => a.leadership)} />
        </div>
        <div className="col">
          <SimpleHtmlEditor ctx={ctx.subCtx(a => a.mentoring)} />
        </div>
        <div className="col">
          <SimpleHtmlEditor ctx={ctx.subCtx(a => a.qualifications)} />
        </div>
        <div className="col">
          <SimpleHtmlEditor ctx={ctx.subCtx(a => a.communications)} />
        </div>
        <div className="col">
          <SimpleHtmlEditor ctx={ctx.subCtx(a => a.emotionalIntelligence)} />
        </div>
      </div>
    </div>
  );
}

export function SimpleHtmlEditor(p: { ctx: TypeContext<string | null>, htmlEditorRef?: React.Ref<HtmlEditorController>; }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  return (
    <ErrorBoundary>
      <FormGroup ctx={p.ctx} label={p.ctx.propertyRoute!.member!.niceName}>
        {div => <div className={classes("html-editor-line", !p.ctx.value && p.ctx.propertyRoute?.member?.required && "sf-mandatory")}>
          {getTimeMachineIcon({ ctx: p.ctx })}
          <HtmlEditor
            onBlur={forceUpdate}
            binding={p.ctx.binding}
            ref={p.htmlEditorRef}
            plugins={[
              new ListCommandsPlugin(),
              new BasicCommandsPlugin(),
            ]}
            toolbarButtons={(c: HtmlEditorController) => <div className="sf-draft-toolbar">
            <InlineStyleButton controller={c} style="BOLD" icon="bold" title="Bold (Ctrl + B)" />
            <InlineStyleButton controller={c} style="ITALIC" icon="italic" title="Italic (Ctrl + I)" />
            <InlineStyleButton controller={c} style="UNDERLINE" icon="underline" title="Underline (Ctrl + U)" />
            <InlineStyleButton controller={c} style="CODE" icon="code" title="Code" />
            <Separator />
            <BlockStyleButton controller={c} blockType="unordered-list-item" icon="list-ul" title="Unordered list" />
            <BlockStyleButton controller={c} blockType="ordered-list-item" icon="list-ol" title="Ordered list" />
            {c.extraButtons()}
          </div>}
            {...p}
          />
        </div>}
      </FormGroup>
    </ErrorBoundary>
  );
}
