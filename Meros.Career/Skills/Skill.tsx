import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController } from '@framework/Lines'
import { CareerPathEntity, CareerPathRangeEntity, ExperienceEntity, PracticeEntity, SkillDegreeDescriptionEmbedded, SkillEntity, TrainingEntity, UserSkillEntity } from '../Meros.Career';
import { EntityLink, FindOptions, SearchControl, SearchValue } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { getToString, newMListElement } from '@framework/Signum.Entities';
import { Tabs, Tab } from 'react-bootstrap';
import { Finder } from '@framework/Finder';
import { getQueryKey, getQueryNiceName } from '@framework/Reflection';
import { SkillDegree } from './SkillDegree';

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
      <AutoLine ctx={ctx.subCtx(s => s.numDegrees)} valueColumns={2} onChange={() => {

        ctx.value.degreeDescriptions.extract(a => a.element.degree > ctx.value.numDegrees);
        Array.range(1, ctx.value.numDegrees + 1)
          .map(degree => {
            if (!ctx.value.degreeDescriptions.some(a => a.element.degree == degree && a.element.practice == null))
              ctx.value.degreeDescriptions.push(newMListElement(SkillDegreeDescriptionEmbedded.New({ degree: degree })));
          })

        forceUpdate();
      }} />
      {
        mlistItemContext(ctx.subCtx(a => a.degreeDescriptions))
          .filter(a => a.value.practice == null)
          .orderBy(a => a.value.degree)
          .map(c => <TextAreaLine key={c.value.degree}
            label={<div className="d-flex"><SkillDegree degree={c.value.degree} skill={ctx.value} />&nbsp;degree {c.value.degree}</div>}
            ctx={c.subCtx(a => a.description)}
            helpText={<div>

              {mlistItemContext(ctx.subCtx(a => a.degreeDescriptions))
                .filter(c2 => c2.value.practice != null && c.value.degree == c2.value.degree)
                .map(c2 => <TextAreaLine key={c2.value.practice!.id} labelColumns={1} ctx={c2.subCtx(a => a.description)} label={<span style={{ color: "black" }}>
                  <a href="#" className="sf-line-button sf-remove" onClick={e => {
                    e.preventDefault();
                    ctx.value.degreeDescriptions.extract(a => a.element == c2.value);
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

                    ctx.value.degreeDescriptions.push(newMListElement(SkillDegreeDescriptionEmbedded.New({ degree: c.value.degree, practice: p })));
                    ctx.value.modified = true;
                    forceUpdate();
                  });

              }}
              >{EntityBaseController.getCreateIcon()} Add Hint for Practice</a>


            </div>}
          />)
      }

      {ctx.value.isNew || <Tabs>
        {getTab({
          queryName: UserSkillEntity,
          filterOptions: [{
            token: UserSkillEntity.token(a => a.skill),
            value: ctx.value,
          }],
          orderOptions: [{
            token: UserSkillEntity.token(a => a.skillDegree),
            orderType: "Descending"
          }],
        })}

        {getTab({
          queryName: CareerPathEntity,
          filterOptions: [{
            token: CareerPathEntity.token(a => a.entity.specificSkills).any().append(a => a.skill),
            value: ctx.value,
          }],
        })}

        {getTab({
          queryName: CareerPathRangeEntity,
          filterOptions: [{
            token: CareerPathRangeEntity.token(a => a.entity.skillDegrees).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: CareerPathRangeEntity.token(a => a.entity.skillDegrees).element().append(a => a.degree),
          }],
          orderOptions: [{
            token: CareerPathRangeEntity.token(a => a.entity.skillDegrees).element().append(a => a.degree),
            orderType: "Descending"
          }],
        })}

        {getTab({
          queryName: TrainingEntity,
          filterOptions: [{
            token: TrainingEntity.token(a => a.entity.skillDegrees).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: TrainingEntity.token(a => a.entity.skillDegrees).element().append(a => a.degree),
          }],
          orderOptions: [{
            token: TrainingEntity.token(a => a.entity.skillDegrees).element().append(a => a.degree),
            orderType: "Descending"
          }],
        })}

        {getTab({
          queryName: ExperienceEntity,
          filterOptions: [{
            token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.degree),
          }],
          orderOptions: [{
            token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.degree),
            orderType: "Descending"
          }],
        })}
      </Tabs>
      }
    </div>
  );
}


function getTab(fo: FindOptions) {

  return (
    <Tab eventKey={getQueryKey(fo.queryName)} title={<span>{getQueryNiceName(fo.queryName)} <SearchValue findOptions={fo} /></span>}>
      <SearchControl findOptions={fo} />
    </Tab>
  );

}

