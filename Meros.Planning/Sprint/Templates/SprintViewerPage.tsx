import * as React from 'react'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, getToString, is, liteKey, newMListElement, toLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import * as Operations from '@framework/Operations'
import * as Finder from '@framework/Finder'
import * as Navigator from '@framework/Navigator'
import { useParams } from 'react-router'
import { ProjectEntity, ProjectMemberEntity } from '../../../Meros.Project/Meros.Project'
import { DateTime } from 'luxon'
import { fetchEntities } from '@framework/Finder'
import { MoodLevel, SprintEntity, SprintDayEntity, SprintDayOperation, SprintMessage, ProjectTeamEntity, SprintFilterModel } from '../Meros.Planning.Sprint'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { EntityLink } from '../../../../Framework/Signum/React/Search'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TaskEntity, TaskState } from '../../../Meros.Tasks/Meros.Tasks'
import { currentUser } from '../../../../Framework/Extensions/Signum.Authorization/AuthClient'
import { ProjectRoleEntity } from '../../Meros.Planning'
import { AutoLine, EntityCombo, EntityLine, TypeContext } from '../../../../Framework/Signum/React/Lines'

export default function SprintViewerPage() {
  const params = useParams();
  const sprintId = params.sprintId;

  const forceUpdate = useForceUpdate();

  const [weekNumber, setWeekNumber] = React.useState(1);

  var sprint = useAPI(signal => sprintId == null ? Promise.resolve(null) : Navigator.API.fetchEntity(SprintEntity, sprintId), [sprintId]);

  var model = React.useMemo(() => {
    var m = SprintFilterModel.New({ sprint: sprint!});
    return m;
  }, [sprint]);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  var members = useAPI(signal => sprint == null ? Promise.resolve(null) : fetchEntities({
    queryName: ProjectMemberEntity,
    filterOptions: [
      { token: ProjectMemberEntity.token(s => s.project), value: sprint.project },
      { token: ProjectMemberEntity.token(s => s.deleted), operation: 'DistinctTo', value: true },
      { token: ProjectMemberEntity.token(s => s.entity.onlyForAccess), operation: 'DistinctTo', value: true}
    ]
  }), [sprint]);

  var teams = useAPI(signal => sprint == null ? Promise.resolve(null) : Finder.getResultTableTyped({
    queryName: ProjectTeamEntity,
    filterOptions: [{ token: ProjectTeamEntity.token(s => s.project), value: sprint.project }]
  }, {
    team: ProjectTeamEntity.token(t => t.entity),
    user: ProjectTeamEntity.token(t => t.entity.members).element().append(m => m.entity?.user)
  }).then(list => list.toObject(t => liteKey(t.user!))), [sprint]);

  var roles = useAPI(signal => sprint == null ? Promise.resolve(null) : Finder.getResultTableTyped({
    queryName: ProjectRoleEntity,
    filterOptions: [{ token: ProjectRoleEntity.token(s => s.project), value: sprint.project }]
  }, {
    role: ProjectRoleEntity.token(t => t.entity),
    assignedTo: ProjectRoleEntity.token(t => t.entity.assignedTo).element().append(m => m)
  }).then(list => list.filter(r => r.assignedTo != null).toObject(t => liteKey(t.assignedTo!))), [sprint]);

  var sprintDays = useAPI(signal => model?.sprint == null ? Promise.resolve(null) : fetchEntities({
    queryName: SprintDayEntity,
    filterOptions: [{ token: SprintDayEntity.token(s => s.sprint), value: toLite(model.sprint)}]
  }), [model?.sprint]);

  if (sprint === undefined || members === undefined || sprintDays === undefined || teams === undefined || roles === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  var days: DateTime[] = [];
  var startDate = model.sprint ? DateTime.fromISO(model.sprint.startDate) : null!;
  var endDate = model.sprint ? DateTime.fromISO(model.sprint.endDate) : null!;
  var sprintDuration = model.sprint ? endDate.diff(startDate, 'week').weeks : 0;
  var userLite = toLite(currentUser());
  var curentUserIsMember = members?.some(m => is(m.user, userLite));

  if(model.sprint)
    for (var i = 0; i < 6; i++) {
      days.push(startDate.plus({ week: weekNumber - 1 }).plus({ day: i }));
    }

  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(s => s.sprint)} onChange={forceUpdate} formGroupHtmlAttributes={{ style: { whiteSpace: 'nowrap' } }}
            findOptions={{ queryName: SprintEntity, filterOptions: [{ token: SprintEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
        <div className="col-sm-2 d-flex mt-4">
          <a className="me-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w - 1); }} style={arrowStyle(weekNumber > 1)}>
            <FontAwesomeIcon icon="circle-arrow-left" />
          </a>
          <h5 className="my-2" style={{ color: "navy" }}><strong>{SprintMessage.Week0.niceToString(weekNumber)}</strong></h5>
          <a className="ms-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w + 1); }} style={arrowStyle(weekNumber < sprintDuration)}>
            <FontAwesomeIcon icon="circle-arrow-right" />
          </a>
        </div>
        <div className="col-sm-1">
          <AutoLine ctx={ctx.subCtx(s => s.task)} onChange={forceUpdate} readonly/>
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(s => s.member)} onChange={forceUpdate} findOptions={{ queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(s => s.team)} onChange={forceUpdate} findOptions={{ queryName: ProjectTeamEntity, filterOptions: [{ token: ProjectTeamEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(s => s.role)} onChange={forceUpdate} findOptions={{ queryName: ProjectRoleEntity, filterOptions: [{ token: ProjectRoleEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
      </div>
      {sprint && <div className={classes("mt-3")} style={{ maxHeight: '80vh', overflow: 'auto' }} >
        <table className="table table-bordered" style={{ tableLayout: 'fixed', wordWrap: 'break-word', borderCollapse: 'separate', borderSpacing: 0 }}>
          <thead className="table-primary" style={{ position: 'sticky', top: 0, zIndex:1 }}>
            <tr >
              <th style={{ width: '13%' }}>{SprintMessage.Person.niceToString()}</th>
              {days.map(wd => <th key={wd.day} style={{ width: '13%' }}>{wd.weekday < 6 ? `${wd.weekdayLong} - ${wd.toLocaleString()}` : SprintMessage.WeeklyTarget.niceToString()}</th>)}
            </tr>
          </thead>
          <tbody className="table-light">
            {curentUserIsMember && <tr><td style={{ background: 0, border: 0, padding: 2 }}></td></tr>}
            {curentUserIsMember && <tr className='mb-2'>
              <td className="ps-2" >
                <div className="d-flex flex-column justify-content-center" style={{ minHeight: 100 }}>
                  <div className="d-flex align-items-center"><SmallProfilePhoto user={userLite} className="me-2" /> {getToString(userLite)}</div>
                  {teams?.[liteKey(userLite)] && <small className="ms-5">{getToString(teams?.[liteKey(userLite)].team)}</small>}
                  {roles?.[liteKey(userLite)] && <small className="ms-5">{getToString(roles?.[liteKey(userLite)].role)}</small>}
                </div>
              </td>
              {days.map(wd => {
                var sd = sprintDays?.filter(sd => is(sd.user, userLite) && sd.date == wd.toISODate()).singleOrNull();
                return <td key={wd.day} ><SprintDay
                  sprintDay={sd}
                  project={sprint!.project}
                  onTaskSelected={tasks => {
                    if (sd == null) {
                      sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: userLite, date: wd.toISODate()! });
                    }
                    else {
                      sprintDays?.remove(sd);
                    }
                    tasks.forEach(t => sd!.tasks.push(newMListElement(t)));
                    sd.modified = true;
                    Operations.API.executeEntity(sd, SprintDayOperation.Save).then(pack => {
                      sprintDays?.push(pack.entity);
                      forceUpdate();
                    });

                  }}

                  onMoodSelected={wd.weekday == 6 ? undefined : mood => {
                    if (sd?.mood == mood)
                      return;

                    if (sd == null) {
                      sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: userLite, date: wd.toISODate()! });
                    }
                    else {
                      sprintDays?.remove(sd);
                    }
                    sd.mood = mood;
                    sd.modified = true;
                    Operations.API.executeEntity(sd, SprintDayOperation.Save).then(pack => {
                      sprintDays?.push(pack.entity);
                      forceUpdate();
                    });
                  }}
                /></td>
              })}
            </tr>}
            {curentUserIsMember && <tr><td style={{ background: 0, border: 0, padding: 2 }}></td></tr>}
            {members?.filter(m => !is(m.user, userLite))
              .filter(m => !model?.member ? true : is(m, model.member))
              .filter(m => !model?.team ? true : teams?.[liteKey(m.user)]?.team && is(teams?.[liteKey(m.user)].team, model.team))
              .filter(m => !model?.role ? true : roles?.[liteKey(m.user)]?.role && is(roles?.[liteKey(m.user)].role, model.role))
              .map(m => {
              return <tr key={m.id} >
                <td className="ps-2" >
                  <div className="d-flex flex-column justify-content-center" style={{ minHeight: 100 }}>
                    <div className="d-flex align-items-center"><SmallProfilePhoto user={m.user} className="me-2" /> {getToString(m.user)}</div>
                    {teams?.[liteKey(m.user)] && <small className="ms-5">{getToString(teams?.[liteKey(m.user)].team)}</small>}
                    {roles?.[liteKey(m.user)] && <small className="ms-5">{getToString(roles?.[liteKey(m.user)].role)}</small>}
                  </div>
                </td>
                {days.map(wd => {
                  var sd = sprintDays?.filter(sd => is(sd.user, m.user) && sd.date == wd.toISODate()).singleOrNull();
                  return <td key={wd.day} ><SprintDay
                    sprintDay={sd}
                    project={sprint!.project}
                    onTaskSelected={tasks => {
                      if (sd == null) {
                        sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: m.user, date: wd.toISODate()! });
                      }
                      else {
                        sprintDays?.remove(sd);
                      }
                      tasks.forEach(t => sd!.tasks.push(newMListElement(t)));
                      sd.modified = true;
                      Operations.API.executeEntity(sd, SprintDayOperation.Save).then(pack => {
                        sprintDays?.push(pack.entity);
                        forceUpdate();
                      });

                    }}

                    onMoodSelected={wd.weekday == 6 ? undefined : mood => {
                      if (sd?.mood == mood)
                        return;

                      if (sd == null) {
                        sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: m.user, date: wd.toISODate()! });
                      }
                      else {
                        sprintDays?.remove(sd);
                      }
                      sd.mood = mood;
                      sd.modified = true;
                      Operations.API.executeEntity(sd, SprintDayOperation.Save).then(pack => {
                        sprintDays?.push(pack.entity);
                        forceUpdate();
                      });
                    }}
                  /></td>
                })}
              </tr>
            })}
          </tbody>
        </table>
      </div>}
    </div>
  );
}

function SprintDay(p: {
  sprintDay?: SprintDayEntity | null,
  project: Lite<ProjectEntity>,
  onTaskSelected: (task: Lite<TaskEntity>[]) => void,
  onMoodSelected?: (mood: MoodLevel) => void
}) {
  var sd = p.sprintDay;
  return (
    <div>
      {p.onMoodSelected && <MoodScale sprintDay={sd} onMoodSelected={p.onMoodSelected} />}
      {sd?.tasks.map(t => <Task key={t.rowId} task={t.element} />)}
      <a className="text-secondary" href="#" onClick={e => {
        e.preventDefault();
        Finder.findMany({
          queryName: TaskEntity,
          includeDefaultFilters: false,
          filterOptions: [
            { token: TaskEntity.token(t => t.project), value: p.project, frozen: true },
            { token: TaskEntity.token(t => t.state), value: TaskState.value('Active'), frozen: true },
            p.sprintDay ? { token: TaskEntity.token(t => t.entity).expression("SprintDays").all(), operation: 'DistinctTo', value: p.sprintDay, frozen: true } : undefined,
          ]
        }).then(tasks => {
          if (tasks?.length)
            p.onTaskSelected(tasks as Lite<TaskEntity>[]);
        });
      }}><small>{SprintMessage.SelectTask.niceToString()}</small></a>
    </div>
  );
}
function Task(p: { task: Lite<TaskEntity> }) {
  return (
    <div className="card m-1 p-1" style={{ overflow: 'hidden', textOverflow:'ellipsis' }} >
      <small><EntityLink lite={p.task} /></small>
    </div>
  );
}

function MoodScale(p: { sprintDay?: SprintDayEntity | null, onMoodSelected: (mood: MoodLevel) => void }) {
  var sd = p.sprintDay;
  var nullColor = '#e8ebeb';
  return (
    <div className="d-flex">
      <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected('Great'); }} ><FontAwesomeIcon size={'2x'} icon="face-grin" color={sd?.mood == 'Great' ? 'green' : nullColor} /></a></div>
      <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected('Good'); }} ><FontAwesomeIcon size={'2x'} icon="face-smile" color={sd?.mood == 'Good' ? 'lightgreen' : nullColor} /></a></div>
      <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected('SoSo'); }} ><FontAwesomeIcon size={'2x'} icon="face-meh" color={sd?.mood == 'SoSo' ? 'gold' : nullColor} /></a></div>
      <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected('Bad'); }} ><FontAwesomeIcon size={'2x'} icon="face-angry" color={sd?.mood == 'Bad' ? 'orange' : nullColor} /></a></div>
      <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected('Worst'); }} ><FontAwesomeIcon size={'2x'} icon="face-tired" color={sd?.mood == 'Worst' ? 'red' : nullColor} /></a></div>
    </div>
  );
}

function arrowStyle(isEnabled: boolean): React.CSSProperties {
  return {
    marginLeft: "5px",
    marginRight: "5px",
    marginBottom: "5px",
    color: "#d5dbe1",
    fontSize: "1.5em",
    opacity: isEnabled ? undefined : 0.2,
    pointerEvents: isEnabled ? undefined : "none"
  }
}
