import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityLine, EntityTable, TypeContext, AutoLine, FormGroup, FormControlReadonly, TextBoxLine, FindOptionsAutocompleteConfig, EntityStrip, CheckboxLine } from '@framework/Lines'
import { ExperienceMessage, SkillLevelEmbedded, SkillEntity, TrainingEntity, UserSkillEntity, UserTrainingEntity } from '../Meros.Career';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { useForceUpdate } from '@framework/Hooks';
import { toAbsoluteUrl } from '@framework/AppContext';
import { classes } from '@framework/Globals';
import { getToString, is, Lite, MList, toLite } from '@framework/Signum.Entities';
import { EntityLink, FindOptions, SearchControl } from '@framework/Search';
import { ResultRow } from '@framework/FindOptions';
import { SkillLevelMaster, SkillLevelEdit, SkillLevelTooltip } from './SkillLevel';
import { SkillClient } from '../SkillClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { LinkLine, SkillLevelStrip } from './SkillLevelStrip';

export default function Training(p: { ctx: TypeContext<TrainingEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      {ctx.value.isNew && <div className="alert alert-warning" role="alert">
        You are creating a new Training type that will be seen by anyone.<br />
        Avoid creating Trainings that are too unrelated with our core business. <br />
        Try to fill all the information that you know, including the skill levels that you think this training provides, not the ones you currently have.
      </div>}
      <div className="row">
        <div className="col-sm-8">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.name)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(s => s.issuer)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.type)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.duration)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.price)} />
            </div>
          </div>

          <AutoLine ctx={ctx.subCtx(s => s.description)} />

          <LinkLine ctx={ctx.subCtx(s => s.url)} />

          {!ctx.value.isNew && <SearchControl showTitle="display-6"
            findOptions={{ queryName: UserTrainingEntity, filterOptions: [{ token: UserTrainingEntity.token(a => a.training), value: ctx.value }] }} />}

        </div>
        <div className="col-sm-4">
          <SkillLevelStrip ctx={ctx.subCtx(a => a.skillLevels)} />
        </div>
      </div>

    </div>
  );

}
