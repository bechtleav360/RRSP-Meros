import * as React from 'react'
import { EntityLine, EntityTable, TypeContext, AutoLine } from '@framework/Lines'
import { ExperienceEntity, LearningEntity, LearningOperation, UserSkillEntity, UserSkillMessage } from '../Meros.Career';
import { SearchControl } from '@framework/Search';

export default function UserSkill(p: { ctx: TypeContext<UserSkillEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 3 });
  
  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.user)} readOnly />
        </div>
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.skill)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(s => s.level)} />
        </div>
        <div className="col-sm-3">
          <AutoLine ctx={ctx.subCtx(s => s.interest)} />
        </div>
      </div>

      {ctx.value.isNew || <SearchControl showTitle="h4" findOptions={{
        queryName: LearningEntity,
        filterOptions: [
          { token: LearningEntity.token(a => a.user), value: ctx.value.user },
          { token: LearningEntity.token(a => a.skill), value: ctx.value.skill },
        ],
      }} />}

      {ctx.value.isNew || <SearchControl showTitle="h4" findOptions={{
        queryName: ExperienceEntity,
        filterOptions: [
          { token: ExperienceEntity.token(a => a.user), value: ctx.value.user },
          { token: ExperienceEntity.token(a => a.usedSkills).any(), value: ctx.value.skill },
        ],
      }} />}

    </div>
  );
}
