import * as React from 'react'
import { TypeContext, AutoLine } from '@framework/Lines'
import { TrainingEntity, UserCertificateEntity, UserTrainingEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SearchControl } from '@framework/Search';
import { LinkLine, SkillLevelStrip } from './SkillLevelStrip';

export default function Certificate(p: { ctx: TypeContext<TrainingEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  return (
    <div>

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
            findOptions={{ queryName: UserCertificateEntity, filterOptions: [{ token: UserCertificateEntity.token(a => a.certificate), value: ctx.value }] }} />}

        </div>
        <div className="col-sm-4">
          <SkillLevelStrip ctx={ctx.subCtx(a => a.skillLevels)} />
        </div>
      </div>

    </div>
  );

}
