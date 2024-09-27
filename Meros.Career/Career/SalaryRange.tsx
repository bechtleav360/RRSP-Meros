import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, FormGroup, EntityTable, FormControlReadonly } from '@framework/Lines'
import { SalaryRangeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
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
import { SkillLevelLine } from '../Skills/SkillLevel';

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
      <EntityTable ctx={ctx.subCtx(s => s.skillLevels)} columns={[
        {
          headerHtmlAttributes: { style: { width: "20%" } },
          property: a => a.skill,
          template: ctx => <EntityCombo ctx={ctx.subCtx(a => a.skill)} view onChange={forceUpdate}
            findOptions={{
              queryName: SkillEntity,
              filterOptions: [{ token: SkillEntity.token(a => a.entity!.isGeneral), value: true }]
            }} />
        },
        {
          headerHtmlAttributes: { style: { width: "100%" } },
          property: a => a.level,
          template: ctx => ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(a => a.level)} skill={ctx.value.skill} practice={null} />
        },
      ]} />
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
