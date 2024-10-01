import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController, FormGroup, TextAreaLineController } from '@framework/Lines'
import { CareerPathEntity, CareerPathRangeEntity, ExperienceEntity, PracticeEntity, SkillLevelDescriptionEmbedded, SkillEntity, TrainingEntity, UserSkillEntity, CertificateEntity } from '../Meros.Career';
import { EntityLink, FindOptions, SearchControl, SearchValue } from '@framework/Search';
import { SkillClient } from '../SkillClient';
import { useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { getToString, newMListElement } from '@framework/Signum.Entities';
import { Tabs, Tab } from 'react-bootstrap';
import { Finder } from '@framework/Finder';
import { getQueryKey, getQueryNiceName } from '@framework/Reflection';
import { SkillLevel } from './SkillLevel';
import TextArea from '@framework/Components/TextArea';
import { classes } from '@framework/Globals';
import Markdown from 'react-markdown';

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
          .map(c =>

                <MarkDownTextAreaLine key={c.value.level}
                  label={<div className="d-flex"><SkillLevel level={c.value.level} skill={ctx.value} />&nbsp;Level {c.value.level}</div>}
                  ctx={c.subCtx(a => a.description)}
                  helpText={<div>

                    {mlistItemContext(ctx.subCtx(a => a.levelDescriptions))
                      .filter(c2 => c2.value.practice != null && c.value.level == c2.value.level)
                      .map(c2 => <MarkDownTextAreaLine key={c2.value.practice!.id} ctx={c2.subCtx(a => a.description, { formGroupStyle: "Basic" })} label={<span style={{ color: "black" }}>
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
                />
          )
      }

      {ctx.value.isNew || <Tabs>
        {getTab({
          queryName: UserSkillEntity,
          filterOptions: [{
            token: UserSkillEntity.token(a => a.skill),
            value: ctx.value,
          }],
          orderOptions: [{
            token: UserSkillEntity.token(a => a.skillLevel),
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
            token: CareerPathRangeEntity.token(a => a.entity.skillLevels).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: CareerPathRangeEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
          }],
          orderOptions: [{
            token: CareerPathRangeEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
            orderType: "Descending"
          }],
        })}

        {getTab({
          queryName: CertificateEntity,
          filterOptions: [{
            token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
          }],
          orderOptions: [{
            token: CertificateEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
            orderType: "Descending"
          }],
        })}

        {getTab({
          queryName: TrainingEntity,
          filterOptions: [{
            token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.skill),
            value: ctx.value,
            removeElementWarning: true,
          }],
          columnOptionsMode: "Add",
          columnOptions: [{
            token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
          }],
          orderOptions: [{
            token: TrainingEntity.token(a => a.entity.skillLevels).element().append(a => a.level),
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
            token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.level),
          }],
          orderOptions: [{
            token: ExperienceEntity.token(a => a.entity.usedSkills).element().append(a => a.level),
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


function MarkDownTextAreaLine(p: { ctx: TypeContext<string | null>, label?: React.ReactElement, helpText?: React.ReactElement }) {

  const forceUpdate = useForceUpdate();

  function handleBlur(e: React.FocusEvent<any>) {
    const input = e.currentTarget as HTMLInputElement;
    var fixed = TextAreaLineController.autoFixString(input.value, true, false);
    if (fixed != (p.ctx.value ?? ""))
      p.ctx.value = fixed ?? null;

    forceUpdate();

  };

  return <FormGroup ctx={p.ctx} label={p.label} helpText={p.helpText}>
    {id =>
      <div className="row">
        <div className="col-sm-6">
          <TextArea value={p.ctx.value ?? ""}
            onChange={e => { p.ctx.value = e.currentTarget.value; forceUpdate(); }}
            onBlur={handleBlur}
            className={classes(p.ctx.formControlClass, p.ctx.memberInfo().required && !p.ctx.readOnly && !p.ctx.value && "sf-mandatory")} />
        </div>
        <div className="col-sm-6">
          <Markdown>{p.ctx.value}</Markdown>
        </div>
      </div>
    }
  </FormGroup>

}
