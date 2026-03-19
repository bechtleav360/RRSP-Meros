import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityCombo, CheckboxLine, EntityBaseController,FormGroup } from '@framework/Lines'
import { EntityLink, SearchValueLine } from '@framework/Search'
import { Operations } from '@framework/Operations'
import { useForceUpdate, useVersion } from '@framework/Hooks';
import { Color } from '@framework/Basics/Color';
import {
  EntityControlMessage,
  Lite, getToString, is, toLite } from '@framework/Signum.Entities';
import { Finder } from '@framework/Finder';
import { DomainAssignedLabelOperation,
  DomainLabelEntity, 
  DomainLabelLiteModel, 
  DomainLabelMessage } from '../Meros.PortfolioExt.DomainLabel';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { Navigator } from '../../../../Framework/Signum/React/Navigator';
import { LinkButton } from '@framework/Basics/LinkButton';
import { EntityOperationContext } from '@framework/Operations';
import { ProtocolModel } from '../../../Meros.Protocol/Meros.Protocol';
import { getContrastingTextColor } from '../../../Meros.Tasks/Templates/TaskLabel';

export default function DomainLabel(p: { ctx: TypeContext<DomainLabelEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.name)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(t => t.color, { labelColumns: 4 })} />
        </div>
      </div>
    </div>
  );
}

export function DomainLabels(p: { domain: Lite<IDomainEntity> }): React.JSX.Element {
  const labels = Finder.useInDB<Lite<DomainLabelEntity>[]>(p.domain, ProjectEntity.token(p => p.entity).expression("DomainLabels").separatedByComma(), [p.domain]);
  
  return (
    <span>
      {labels && labels.map(l => <small key={l.id} className='mx-1'>{Navigator.renderLite(l)}</small>)}
    </span>
  );
}

export function DomainLabelsEditor(p: { ctx: TypeContext<IDomainEntity> }): React.JSX.Element {
  
  const [version, updateVersion] = useVersion();
  
  const labels = Finder.useInDB<Lite<DomainLabelEntity>[]>(p.ctx.value, ProjectEntity.token(p => p.entity).expression("DomainLabels").separatedByComma(), [p.ctx.value, version]);
  
  var removeEoc = EntityOperationContext.fromTypeContext(p.ctx, DomainAssignedLabelOperation.RemoveLabel);
  var assignEoc = EntityOperationContext.fromTypeContext(p.ctx, DomainAssignedLabelOperation.AssignLabel);

  return (
    <FormGroup label={DomainLabelEntity.nicePluralName()} ctx={p.ctx}>
    {id => 
        <div id={id}>
          {labels && labels.map(l => {
            const bgColor = (l.model as DomainLabelLiteModel)?.color ?? '#808080';
            const textColor = getContrastingTextColor(bgColor);
            const borderColor = getContrastingTextColor(bgColor);
            return (
              <span key={l.id} className='me-2 d-inline-flex align-items-center' style={{ backgroundColor: bgColor, maxWidth: '100%'}} >
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    minWidth: 0,
                    flex: 1
                  }}
                >
                  {Navigator.renderLite(l)}
                </span>

               {/*removeEoc != null && removeEoc.canExecute == null && (*/}
                  <>
                    <LinkButton 
                    style={{
                      paddingLeft: '2px', color: textColor, borderLeft: `1px solid ${borderColor}`}} 
                      className="sf-line-button sf-remove" 
                      title={EntityControlMessage.Remove.niceToString()} 
                      onClick={async () => {
                        await Operations.API.executeLite(toLite(p.ctx.value), DomainAssignedLabelOperation.RemoveLabel, l);
                        Operations.notifySuccess();
                        updateVersion();
                      }}
                    >
                      {EntityBaseController.getRemoveIcon()}
                    </LinkButton>
                  </>
                {/*)}*/}
              </span>
            );
          })}
          {labels && assignEoc != null && assignEoc.canExecute == null && <LinkButton className="sf-line-button sf-find" title={EntityControlMessage.Find.niceToString()} onClick={async () => {
            const label = await Finder.find({
              queryName: DomainLabelEntity,
              filterOptions: [
                { token: DomainLabelEntity.token(a => a.entity), operation: "IsNotIn", value: labels, frozen: true }
              ]
            }, {
              message: DomainLabelMessage.SelectLabel.niceToString()
            });

            if (label == null)
              return;
        
            await Operations.API.executeLite(toLite(p.ctx.value), DomainAssignedLabelOperation.AssignLabel, label);
            Operations.notifySuccess();
            updateVersion();
          }}>{EntityBaseController.getFindIcon()}</LinkButton>  
          }
        </div>
      }
    </FormGroup>
  );
}
