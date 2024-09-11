import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine } from '@framework/Lines'
import { SkillEntity, SkillLevelDescriptionEmbedded, UserSkillEntity } from '../Meros.Career';
import { SearchControl } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { LevelRating } from './SkillLevel';
import { useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { newMListElement } from '@framework/Signum.Entities';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ labelColumns: 4 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.isGeneral)} />
      <AutoLine ctx={ctx.subCtx(s => s.subName)} />
      <AutoLine ctx={ctx.subCtx(s => s.description)} />
      <AutoLine ctx={ctx.subCtx(s => s.numLevels)} valueColumns={2} onChange={() => {

        ctx.value.levelDescriptions.extract(a => a.element.level > ctx.value.numLevels);
        Array.range(1, ctx.value.numLevels + 1)
          .map(level => {
            if (!ctx.value.levelDescriptions.some(a => a.element.level == level && a.element.practice == null))
              ctx.value.levelDescriptions.push(newMListElement(SkillLevelDescriptionEmbedded.New({ level: level })));
          })
   
        forceUpdate();
      }} />
      {
        mlistItemContext(ctx.subCtx(a => a.levelDescriptions))
          .orderBy(a => a.value.practice?.id)
          .orderBy(a => a.value.level)
          .map(c => <TextAreaLine key={c.value.level}
            label={"Description Level " + c.value.level }
            ctx={c.subCtx(a => a.description)} labelIcon={<LevelRating level={c.value.level} skill={ctx.value} />} />)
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

