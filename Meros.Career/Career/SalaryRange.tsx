import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { OrganizationalUnitEntity, PositionEntity, PracticeEntity, SalaryRangeEntity, SkillEntity, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';

export default function SalaryRange(p: { ctx: TypeContext<SalaryRangeEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });


  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.level)} />
        </div>
      </div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.minSalary)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.maxSalary)} />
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

function SimpleHtmlEditor(p: { ctx: TypeContext<string> }) {
  return <HtmlEditorLine ctx={p.ctx} />
}
