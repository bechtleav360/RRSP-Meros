import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController } from '@framework/Lines'
import { PracticeEntity, SkillEntity, SkillLevelDescriptionEmbedded, UserSkillEntity } from '../Meros.Career';
import { EntityLink, SearchControl } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { LevelRating } from './SkillLevel';
import { useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { getToString, newMListElement } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';

export default function Skill(p: { ctx: TypeContext<SkillEntity> }): React.JSX.Element {

  const ctx = p.ctx.subCtx({ labelColumns: 2 });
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
          .filter(a => a.value.practice == null)
          .orderBy(a => a.value.level)
          .map(c => <TextAreaLine key={c.value.level}
            label={<div className="d-flex"><LevelRating level={c.value.level} skill={ctx.value} />&nbsp;Level {c.value.level}</div>}
            ctx={c.subCtx(a => a.description)}
            helpText={<div>

              {mlistItemContext(ctx.subCtx(a => a.levelDescriptions))
                .filter(c2 => c2.value.practice != null && c.value.level == c2.value.level)
                .map(c2 => <TextAreaLine key={c2.value.practice!.id} labelColumns={1} ctx={c2.subCtx(a => a.description)} label={<span style={{ color: "black" }}>
                  <a href="#" className="sf-line-button sf-remove" onClick={e => {
                    e.preventDefault();
                    ctx.value.levelDescriptions.extract(a => a.element == c2.value);
                    ctx.value.modified = true;
                    forceUpdate();

                  }} >{EntityBaseController.getRemoveIcon()}</a> Hint for <EntityLink lite={c2.value.practice!} /></span>} />)
              }
              <a href="#" className="sf-line-button sf-create" onClick={e => {
                e.preventDefault();
                Finder.find(PracticeEntity)
                  .then(p => {
                    if (!p)
                      return;

                    ctx.value.levelDescriptions.push(newMListElement(SkillLevelDescriptionEmbedded.New({ level: c.value.level, practice: p })));
                    ctx.value.modified = true;
                    forceUpdate();
                  });

              }}
              >{EntityBaseController.getCreateIcon()} Add Hint for Practice</a>


            </div>}
          />)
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

