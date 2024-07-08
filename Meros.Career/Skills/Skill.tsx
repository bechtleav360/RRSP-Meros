import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine } from '@framework/Lines'
import { SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { StarLevelRating } from './StarLevel';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <EntityCombo ctx={ctx.subCtx(s => s.group)} create />
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />

      <div className="row">
        <div className="col">
          <AutoLine ctx={ctxBasic.subCtx(s => s.skillLevel1)} labelIcon={<StarLevelRating level={1}/>}/>
        </div>
        <div className="col">
          <AutoLine ctx={ctxBasic.subCtx(s => s.skillLevel2)} labelIcon={<StarLevelRating level={2} />} />
        </div>
        <div className="col">
          <AutoLine ctx={ctxBasic.subCtx(s => s.skillLevel3)} labelIcon={<StarLevelRating level={3} />} />
        </div>
        <div className="col">
          <AutoLine ctx={ctxBasic.subCtx(s => s.skillLevel4)} labelIcon={<StarLevelRating level={4} />} />
        </div>
        <div className="col">
          <AutoLine ctx={ctxBasic.subCtx(s => s.skillLevel5)} labelIcon={<StarLevelRating level={5} />} />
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

