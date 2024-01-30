import * as React from 'react'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, getToString, is, newMListElement, toLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import * as Operations from '@framework/Operations'
import * as Finder from '@framework/Finder'
import * as Navigator from '@framework/Navigator'
import { useParams } from 'react-router'
import { ProjectEntity, ProjectMemberEntity } from '../../../Meros.Project/Meros.Project'
import { DateTime } from 'luxon'
import { fetchEntities } from '@framework/Finder'
import { MoodLevel, SprintEntity, SprintDayEntity, SprintDayOperation, SprintMessage } from '../Meros.Planning.Sprint'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { EntityLink } from '../../../../Framework/Signum/React/Search'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TaskEntity, TaskState } from '../../../Meros.Tasks/Meros.Tasks'

export default function SprintViewerPage() {
  const params = useParams();
  const sprintId = params.sprintId;

  const forceUpdate = useForceUpdate();

  const [weekNumber, setWeekNumber] = React.useState(1);

  var sprint = useAPI(signal => sprintId == null ? Promise.resolve(null) : Navigator.API.fetchEntity(SprintEntity, sprintId), [sprintId]);

  var members = useAPI(signal => sprint == null ? Promise.resolve(null) : fetchEntities({
    queryName: ProjectMemberEntity,
    filterOptions: [
      { token: ProjectMemberEntity.token(s => s.project), value: sprint.project },
      { token: ProjectMemberEntity.token(s => s.deleted), operation: 'DistinctTo', value: true },
      { token: ProjectMemberEntity.token(s => s.entity.onlyForAccess), operation: 'DistinctTo', value: true}
    ]
  }), [sprint]);


  var sprintDays = useAPI(signal => sprint == null ? Promise.resolve(null) : fetchEntities({
    queryName: SprintDayEntity,
    filterOptions: [{ token: SprintDayEntity.token(s => s.sprint), value: toLite(sprint)}]
  }), [sprint]);

  if (sprint === undefined || members === undefined || sprintDays === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  if (sprint == null)
    return <div>Sprint is not created</div>;

  var days: DateTime[] = [];
  var startDate = DateTime.fromISO(sprint.startDate);
  var endDate = DateTime.fromISO(sprint.endDate);
  var sprintDuration = endDate.diff(startDate, 'week').weeks;

  for (var i = 0; i < 6; i++) {
    days.push(startDate.plus({ week: weekNumber - 1 }).plus({ day: i }));
  }

  return (
    <div>
      <div className="row align-items-end">
        <div className="col-sm-5">
          <div className='d-flex align-items-center' style={{ overflow: 'hidden' }}><h5><strong className='me-1'>{SprintEntity.niceName()}</strong><EntityLink lite={toLite(sprint)} style={{ overflow: 'hidden' }} /></h5> </div>
        </div>
        <div className="col-sm-7 d-flex">
          <a className="me-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w - 1); }} style={arrowStyle(weekNumber > 1)}>
            <FontAwesomeIcon icon="circle-arrow-left" />
          </a>
          <h5 className="my-2" style={{ color: "navy" }}><strong>{SprintMessage.Week0.niceToString(weekNumber)}</strong></h5>
          <a className="ms-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w + 1); }} style={arrowStyle(weekNumber < sprintDuration)}>
            <FontAwesomeIcon icon="circle-arrow-right" />
          </a>
        </div>
      </div>
      <div className={classes("mt-3")} >
        <table className="table table-bordered" style={{ tableLayout: 'fixed', wordWrap: 'break-word' }}>
          <thead className="table-primary">
            <tr >
              <th style={{ width: '13%' }}>{SprintMessage.Person.niceToString()}</th>
              {days.map(wd => <th key={wd.day} style={{ width: '13%' }}>{wd.weekday < 6 ? `${wd.weekdayLong} - ${wd.toLocaleString()}` : SprintMessage.WeeklyTarget.niceToString() }</th>)}
            </tr>
          </thead>
          <tbody className="table-light">
            {members?.map(m => {
              return <tr key={m.id} >
                <td className="ps-2" >
                  <div className="d-flex align-items-center" style={{ minHeight: 100 }}><SmallProfilePhoto user={m.user} className="me-2" /> {getToString(m.user)}</div>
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
      </div>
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
