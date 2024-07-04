import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { SkillClient } from '../SkillClient';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <EntityCombo ctx={ctx.subCtx(s => s.group)} create />
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />

      <div className="row">
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.keywordsBeginner)} labelHtmlAttributes={{ style: SkillClient.skillLevelStyle("Beginner") }} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.keywordsIntermediate)} labelHtmlAttributes={{ style: SkillClient.skillLevelStyle("Intermediate") }} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.keywordsAdvanced)} labelHtmlAttributes={{ style: SkillClient.skillLevelStyle("Advanced") }} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctxBasic.subCtx(s => s.keywordsMaster)} labelHtmlAttributes={{ style: SkillClient.skillLevelStyle("Master") }} />
        </div>
      </div>


      {ctx.value.isNew || <SearchControl showTitle="display-6" findOptions={{
        queryName: UserSkillEntity,
        filterOptions: [{
          token: UserSkillEntity.token(a => a.skill),
          value: ctx.value,
        }]
      }} />}
    </div>
  );
}

