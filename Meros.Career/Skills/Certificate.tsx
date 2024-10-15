import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { CertificateEntity, TrainingEntity, UserCertificateEntity, UserTrainingEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SearchControl } from '@framework/Search';
import { LinkLine, SkillLevelStrip } from './SkillLevelStrip';
import { Entity } from '@framework/Signum.Entities';
import Markdown from 'react-markdown';

export default function Certificate(p: { ctx: TypeContext<CertificateEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  const [isPreview, setIsPreview] = useIsPreview(p.ctx.value);

  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <div className="row">
            <div className="col-sm-8">
              <AutoLine ctx={ctx.subCtx(s => s.name)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.issuer)} />
            </div>
          </div>

          <div className="row">
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.level)} />
              <AutoLine ctx={ctx.subCtx(s => s.role)} />
              <AutoLine ctx={ctx.subCtx(s => s.renewalFrequency)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.product)} />
              <AutoLine ctx={ctx.subCtx(s => s.subject)} />
              <AutoLine ctx={ctx.subCtx(s => s.lastUpdated)} />
            </div>
            <div className="col-sm-4">
              <AutoLine ctx={ctx.subCtx(s => s.price)} />
              <AutoLine ctx={ctx.subCtx(s => s.duration)} />
            </div>
          </div>

          <LinkLine ctx={ctx.subCtx(s => s.url)} />

          <a href="#" onClick={e => { e.preventDefault(); setIsPreview(!isPreview); }}>
            <FontAwesomeIcon icon={isPreview ? "edit" : "eye"} className="me-1" />{isPreview ? "Edit" : "Preview"}
          </a>

          {isPreview ?
            <Markdown>{ctx.value.description}</Markdown> :
            <AutoLine ctx={ctx.subCtx(s => s.description)} />
          }



          {!ctx.value.isNew && <SearchControl showTitle="display-6"
            findOptions={{ queryName: UserCertificateEntity, filterOptions: [{ token: UserCertificateEntity.token(a => a.certificate), value: ctx.value }] }} />}

        </div>
        <div className="col-sm-4">
          <SkillLevelStrip ctx={ctx.subCtx(a => a.skillLevels)} />

          <EntityStrip ctx={ctx.subCtx(a => a.dependencies)} />
        </div>
      </div>

    </div>
  );

}

function useIsPreview(entity: Entity): [boolean, (val: boolean) => void] {

  const [isPreview, setIsPreview] = React.useState(!entity.isNew);

  React.useEffect(() => {
    if (isPreview != !entity.isNew)
      setIsPreview(!entity.isNew);
  }, [entity]);

  return [isPreview, setIsPreview]  
} 
