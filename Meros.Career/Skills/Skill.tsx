import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine } from '@framework/Lines'
import { SkillEntity, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { StarLevelRating } from './StarLevel';
import { useForceUpdate } from '@framework/Hooks';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      {!ctx.value.isNew && < EntityCombo ctx={ctx.subCtx(s => s.group)} create />}
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.numLevels)} valueColumns={2} onChange={() => {
        ctx.value.numLevels = Math.max(1, Math.min(ctx.value.numLevels ?? 5, 7));
        forceUpdate();
      }} helpText={<CheckboxLine ctx={ctx.subCtx(a => a.allowsHalfStar)} inlineCheckbox onChange={forceUpdate} />} />

      {
        Array.range(1, ctx.value.numLevels + 1).map(level =>
          <AutoLine key={level} ctx={ctxBasic.subCtx("skillLevel" + level)} labelIcon={<StarLevelRating level={level} skill={ctx.value} />} />
        )
      }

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

