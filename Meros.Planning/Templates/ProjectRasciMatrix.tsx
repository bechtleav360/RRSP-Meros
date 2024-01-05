import * as React from 'react'
import { TypeContext, AutoLine, EntityTable, EntityTableColumn, ReadonlyBinding, EntityStrip, TextBoxLine, TextAreaLine } from '@framework/Lines'
import { ProjectRASCIMatrixEntity, RasciMessage, RasciTaskEntity, TaskRoleEmbedded } from '../Meros.Planning';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import * as Finder from '@framework/Finder';
import { mlistItemContext } from '@framework/TypeContext';
import { JavascriptMessage, MList, getToString, is, newMListElement } from '@framework/Signum.Entities';
import { MListElementBinding } from '@framework/Reflection';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AutoLineModal from '@framework/AutoLineModal';
import MessageModal from '@framework/Modals/MessageModal';
import { KeyNames } from '@framework/Components';
import { ProjectMemberEntity, ProjectPositionEntity } from '../../Meros.Project/Meros.Project';

export default function ProjectRasciMatrix(p: { ctx: TypeContext<ProjectRASCIMatrixEntity> }) {
  const forceUpdate = useForceUpdate();
  
  const [task, setTask] = React.useState<string | undefined>(undefined);
  const [role, setRole] = React.useState<string | undefined>(undefined);

  var members = useAPI(() =>  p.ctx.value.project == null ? Promise.resolve(null) : Finder.fetchEntities({queryName: ProjectMemberEntity, 
    filterOptions:[
      {token: ProjectMemberEntity.token(pm => pm.project), value: p.ctx.value.project},
      {token: ProjectMemberEntity.token(pm => pm.position), operation: 'DistinctTo', value: null},
    ]}), []);
  if(members === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var textWidth = 100 - 4 - ctx.value.roles.length * 6;

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.project, {formGroupStyle: 'Basic'})} readOnly/>
      <fieldset>
        <EntityTable avoidFieldSet create ctx={ctx.subCtx(p => p.tasks)} 
        firstColumnHtmlAttributes={{ style: { width: "4%", padding: 0 } }}
        filterRows={(ctxs: TypeContext<RasciTaskEntity>[]) => ctxs.filter(ctx => task != null ? ctx.value.task.toUpperCase().contains(task) : true)} 
        columns={EntityTable.typedColumns<RasciTaskEntity>([
        {
          property: p => p.task,
          header: <div className='h-100 d-flex flex-column justify-content-between' >
            <div className='d-flex justify-content-end'>
            {RasciTaskEntity.nicePropertyName(t => t.roles)}
            <a className='ms-1' href="#"  title={RasciMessage.ConfigRoles.niceToString()}
              onClick={e => {
                e.preventDefault();
                MessageModal.show({
                  message: <EntityStrip vertical ctx={ctx.subCtx(s => s.roles)} onChange={forceUpdate} onRemove={(role : ProjectPositionEntity) => {
                    ctx.value.tasks.filter(t => t.element.roles.some(tr => is (tr.element.role, role))).forEach(t => {
                      var element = t.element.roles.filter(tr => is (tr.element.role, role)).first();
                      t.element.roles.remove(element);
                      t.element.modified = true;
                    });
                    return Promise.resolve(true);
                  }}/>,
                  title: <><FontAwesomeIcon icon="users" />&nbsp;{RasciMessage.ConfigRoles.niceToString()} </>,
                  buttons: 'ok'
                });
              }}> <FontAwesomeIcon icon="gear"/></a>
          
          </div>
          <div className='d-flex justify-content-end'><input className='form-control form-control-sm' type='text' style={{maxWidth: 200}}
            onChange={v => setRole(v.target.value.toUpperCase())}/></div>
          <div>{ProjectRASCIMatrixEntity.nicePropertyName(t => t.tasks)}</div>
          <div><input className='form-control form-control-sm' type='text' onChange={v => setTask(v.target.value.toUpperCase())} style={{maxWidth: 200}}/></div>
          </div>,
          template: (ectx) => <TextBoxLine             
            ctx={ectx.subCtx(r => r.task)}             
            extraButtons={ebc => <a href='#' style={{marginLeft: 1, marginRight: 2}} className="sf-line-button input-group-text" title={RasciTaskEntity.nicePropertyName(t => t.description)}
            onClick={e => {
              e.preventDefault();
              MessageModal.show({
                message: <div>
                  <TextBoxLine ctx={ectx.subCtx(t => t.task, {formGroupStyle :'Basic'})} />
                  <TextAreaLine ctx={ectx.subCtx(t => t.description, {formGroupStyle :'Basic'})} />
                </div>,
                title: RasciTaskEntity.nicePropertyName(t => t.description),
                buttons: 'ok'
              });
            }}><FontAwesomeIcon icon='ellipsis'/></a>}
            valueHtmlAttributes={{title: ectx.value.description ?? undefined, style:{fontWeight: ectx.value.roles.length == 0 ? 'bold' : undefined}}}/>,
          headerHtmlAttributes: { style: { width: `${textWidth}%` } },
          cellHtmlAttributes: ectx => ({ style: { padding : 0 } }),
        },
        ...ctx.value.roles.filter(r => role != null ? r.element.name.toUpperCase().contains(role) : true).map<EntityTableColumn<RasciTaskEntity>>(r => ({
          property: p => p.roles,
          header: <div title={members?.filter(m => is(m.position, r.element)).map(m => getToString(m)).joinComma(',')} style={{writingMode: 'vertical-lr'}}>
            <div><small>{r.element.name}</small></div> 
            <div><small className='text-secondary'>{members?.filter(m => is(m.position, r.element)).map(m => getToString(m)).joinComma(',').etc(15)}</small></div>
          </div>,
          headerHtmlAttributes: { style: { width: "6%" } },
          cellHtmlAttributes: ectx => ({ style: { padding : 0 } }),
          template: (ectx) => {
            var itemContext = mlistItemContext(ectx.subCtx(r => r.roles)).singleOrNull(a=> is(a.value.role, r.element));
            var mctx =  itemContext ?? createElementContext(ectx.subCtx(e => e.roles), TaskRoleEmbedded.New({role: r.element}));
            return <TextBoxLine ctx={mctx.subCtx(a => a.rASCI)} mandatory={false} formGroupHtmlAttributes={{style:{marginLeft:3, marginRight: 3}}}
              onChange={e => {
                if(!mctx.value.rASCI) {
                  if(itemContext)
                  {
                    ectx.value.roles.remove((itemContext.binding as MListElementBinding<TaskRoleEmbedded>).getMListElement());                
                    ectx.value.modified = true;
                  }
                } else {
                    if(mctx.value.rASCI.match(/[^rRaAsScCiI\s]/gm))
                    {
                      mctx.value.rASCI = e.oldValue;
                      return;
                    }

                    mctx.value.rASCI =  mctx.value.rASCI.toUpperCase();
                    if(!itemContext)
                    {
                      ectx.value.roles.push(newMListElement(mctx.value));
                      ectx.value.modified = true;
                    }  
                }
                forceUpdate();              
              }}
            />},
        }))        
      ])}
      />
      </fieldset>
    </div>
  );
}

function createElementContext(ctx: TypeContext<MList<TaskRoleEmbedded>>, embedded: TaskRoleEmbedded): TypeContext<TaskRoleEmbedded> {
  var pr = ctx.propertyRoute!.addMember("Indexer", "", true);
  return new TypeContext(ctx, undefined, pr, new ReadonlyBinding(embedded, ""));
}
