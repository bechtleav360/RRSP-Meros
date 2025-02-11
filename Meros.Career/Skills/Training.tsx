import * as React from 'react'
import { Alert } from 'react-bootstrap'
import { TypeContext, AutoLine } from '@framework/Lines'
import { TrainingEntity, UserTrainingEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SearchControl } from '@framework/Search';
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

      {p.ctx.readOnly && <Alert variant="info">
        Only Principals can change this Training because it is in state Accepted or it is already in use by other Talents.
      </Alert>}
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
