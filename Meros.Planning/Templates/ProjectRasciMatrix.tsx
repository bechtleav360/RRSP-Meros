import * as React from 'react'
import { TypeContext, AutoLine, EntityTable, EntityTableColumn, ReadonlyBinding, EntityStrip, TextBoxLine, TextAreaLine, MultiValueLine } from '@framework/Lines'
import { ProjectRASCIMatrixEntity, ProjectRoleEntity, RASCIMatrixTemplateEntity, RASCIMatrixTemplateTaskEntity, RASCIMatrixTaskRoleEmbedded, RasciFilterModel, RasciMessage, } from '../Meros.Planning';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { JavascriptMessage, MList, getToString, is, newMListElement, toLite } from '@framework/Signum.Entities';
import { MListElementBinding } from '@framework/Reflection';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { EntityTableController } from '@framework/Lines/EntityTable';
import { KeyNames } from '@framework/Components';
import { AutoFocus } from '@framework/Components/AutoFocus';
import { API } from '../PlanningClient';

export default function ProjectRasciMatrix(p: { ctx: TypeContext<ProjectRASCIMatrixEntity> }) {
  const forceUpdate = useForceUpdate();

  const tableRef = React.useRef<EntityTableController>(null);

  var modelCtx = React.useMemo(() => {
    return TypeContext.root(RasciFilterModel.New()).subCtx({ labelColumns: 4 });
  }, []);

  var ctx = p.ctx.subCtx({ labelColumns: 2 });
  var rasciWidth = 4;
  var textWidth = 100 - 4 - ctx.value.roles.length * rasciWidth;

  return (
    <div>
      <div className="row ">
        <div className="col-sm-10">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-2">
          <button className="btn btn-sm btn-outline-success" style={{ float: 'right' }} onClick={e => {
            e.preventDefault();
            API.exportRASCIToExcel(toLite(ctx.value));
          }}>
            <FontAwesomeIcon icon="download" /> Download Excel
          </button>
        </div>
      </div>
      <fieldset>
        <legend>{RasciMessage.Filters.niceToString()}</legend>
        <div className="row ">
          <div className="col-sm-5">
            <AutoLine ctx={modelCtx.subCtx(s => s.task)} />
          </div>
          <div className="col-sm-5">
            <AutoLine ctx={modelCtx.subCtx(s => s.role)} />
          </div>
          <div className="col-sm-2">
            <button className='btn btn-sm btn-success' style={{ float: 'right' }} onClick={forceUpdate}><FontAwesomeIcon icon="filter" /> {RasciMessage.ApplyFilter.niceToString()}</button>
          </div>
        </div>
      </fieldset>

      <fieldset>
        <EntityTable ref={tableRef} avoidFieldSet create ctx={ctx.subCtx(p => p.tasks)}
          theadClasses='sticky-top'
          createOnBlurLastRow
          firstColumnHtmlAttributes={{ style: { width: "4%", padding: 0 } }}
          filterRows={(ctxs: TypeContext<RASCIMatrixTemplateTaskEntity>[]) => ctxs.filter(ctx => modelCtx.value.task != null ? ctx.value.task.toUpperCase().contains(modelCtx.value.task.toUpperCase()) : true)}
          columns={EntityTable.typedColumns<RASCIMatrixTemplateTaskEntity>([
            {
              property: p => p.task,
              header: <div className='h-100 d-flex flex-column justify-content-between' >
                <div className='d-flex justify-content-end'>
                  {RASCIMatrixTemplateTaskEntity.nicePropertyName(t => t.roles)}
                  <a className='ms-1' href="#" title={RasciMessage.ConfigRoles.niceToString()}
                    onClick={e => {
                      e.preventDefault();
                      MessageModal.show({
                        message: <EntityStrip vertical ctx={ctx.subCtx(s => s.roles)} onChange={forceUpdate}
                          findOptions={{
                            queryName: ProjectRoleEntity,
                            filterOptions: [{ token: ProjectRoleEntity.token(p => p.project), value: ctx.value.project }]
                          }
                          }
                          onRemove={(role: ProjectRoleEntity) => {
                            ctx.value.tasks.filter(t => t.element.roles.some(tr => is(tr.element.role, role))).forEach(t => {
                              var element = t.element.roles.filter(tr => is(tr.element.role, role)).first();
                              t.element.roles.remove(element);
                              t.element.modified = true;
                            });
                            return Promise.resolve(true);
                          }} />,
                        title: <><FontAwesomeIcon icon="users" />&nbsp;{RasciMessage.ConfigRoles.niceToString()} </>,
                        buttons: 'ok'
                      });
                    }}> <FontAwesomeIcon icon="gear" /></a>
                </div>
                <div>{RASCIMatrixTemplateEntity.nicePropertyName(t => t.tasks)}</div>
              </div>,
              template: (ectx) => <AutoFocus delay={100}><TextBoxLine
                ctx={ectx.subCtx(r => r.task)}
                extraButtons={ebc => <a href='#' style={{ marginLeft: 1, marginRight: 2 }} className="sf-line-button input-group-text" title={RASCIMatrixTemplateTaskEntity.nicePropertyName(t => t.description)}
                  onClick={e => {
                    e.preventDefault();
                    MessageModal.show({
                      message: <div>
                        <TextBoxLine ctx={ectx.subCtx(t => t.task, { formGroupStyle: 'Basic' })} />
                        <TextAreaLine ctx={ectx.subCtx(t => t.description, { formGroupStyle: 'Basic' })} />
                      </div>,
                      title: RASCIMatrixTemplateTaskEntity.nicePropertyName(t => t.description),
                      buttons: 'ok'
                    }).then(m => forceUpdate());
                  }}><FontAwesomeIcon icon='ellipsis' /></a>}
                valueHtmlAttributes={{
                  title: ectx.value.description ?? undefined, style: { fontWeight: ectx.value.roles.length == 0 ? 'bold' : undefined },
                  onKeyDown: e => {
                    if (e.ctrlKey && e.key == KeyNames.enter) {
                      e.preventDefault();
                      tableRef.current!.createLastRow();
                    }
                  }
                }} /></AutoFocus>,
              headerHtmlAttributes: { style: { width: `${textWidth}%` } },
              cellHtmlAttributes: ectx => ({ style: { padding: 0 } }),
            },
            ...ctx.value.roles.filter(r => modelCtx.value.role != null ? r.element.name.toUpperCase().contains(modelCtx.value.role.toUpperCase()) : true).map<EntityTableColumn<RASCIMatrixTemplateTaskEntity>>(r => ({
              property: p => p.roles,
              header: <div style={{ writingMode: 'vertical-lr' }} title={r.element.assignedTo.map(m => getToString(m.element)).joinComma(',')}>
                <div><small>{r.element.name}</small></div>
                <div><small className='text-primary'>{r.element.assignedTo.map(m => getToString(m.element)).joinComma(',').etc(15)}</small></div>

              </div>,
              headerHtmlAttributes: { style: { width: `${rasciWidth}%` } },
              cellHtmlAttributes: ectx => ({ style: { padding: 0 } }),
              template: (ectx) => {
                var itemContext = mlistItemContext(ectx.subCtx(r => r.roles)).singleOrNull(a => is(a.value.role, r.element));
                var mctx = itemContext ?? createElementContext(ectx.subCtx(e => e.roles), RASCIMatrixTaskRoleEmbedded.New({ role: r.element }));
                return <TextBoxLine ctx={mctx.subCtx(a => a.rASCI)} mandatory={false} formGroupHtmlAttributes={{ style: { marginLeft: 3, marginRight: 3 } }}
                  onChange={e => {
                    if (!mctx.value.rASCI) {
                      if (itemContext) {
                        ectx.value.roles.remove((itemContext.binding as MListElementBinding<RASCIMatrixTaskRoleEmbedded>).getMListElement());
                        ectx.value.modified = true;
                      }
                    } else {
                      var newVal = e.newValue as string;
                      var oldVal = e.oldValue as string;
                      var dif = newVal?.length > oldVal?.length ? (e.newValue as string).replace(e.oldValue, '').toUpperCase() : undefined;
                      if(dif && e.oldValue?.contains(dif))
                      {
                        mctx.value.rASCI = e.oldValue;
                        return;
                      }

                      if (mctx.value.rASCI.match(/[^rRaAsScCiI\s]/gm)) {
                        mctx.value.rASCI = e.oldValue;
                        return;
                      }

                      mctx.value.rASCI = mctx.value.rASCI.toUpperCase();
                      if (!itemContext) {
                        ectx.value.roles.push(newMListElement(mctx.value));
                        ectx.value.modified = true;
                      }
                    }
                    forceUpdate();
                  }}
                />
              },
            }))
          ])}
        />
      </fieldset>
    </div>
  );
}

function createElementContext(ctx: TypeContext<MList<RASCIMatrixTaskRoleEmbedded>>, embedded: RASCIMatrixTaskRoleEmbedded): TypeContext<RASCIMatrixTaskRoleEmbedded> {
  var pr = ctx.propertyRoute!.addMember("Indexer", "", true);
  return new TypeContext(ctx, undefined, pr, new ReadonlyBinding(embedded, ""));
}
