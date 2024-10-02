import * as React from 'react'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { JavascriptMessage, Lite, MList, SearchMessage, getToString, is, liteKey, newMListElement, parseLite, toLite } from '@framework/Signum.Entities'
import { classes, softCast } from '@framework/Globals'
import { Operations } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { Navigator } from '@framework/Navigator'
import { Constructor } from '@framework/Constructor'
import { useParams } from 'react-router'
import { ProjectEntity, ProjectMemberEntity } from '../../../Meros.Project/Meros.Project'
import { DateTime } from 'luxon'
import { MoodLevel, SprintEntity, SprintDayEntity, SprintDayOperation, SprintMessage, SprintFilterModel, SprintWeekOperation, SprintOperation, SprintWeekEntity, ProjectSprintMixin, ProjectTopicEntity, ProjectTopicOperation } from '../Meros.Planning.Sprint'
import { SmallProfilePhoto } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import { EntityLink, SearchValueLine } from '../../../../Framework/Signum/React/Search'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { LabelEntity, LabelLiteModel, TaskEntity, TaskState } from '../../../Meros.Tasks/Meros.Tasks'
import { MilestoneEntity, ProtocolPointEntity, ProtocolPointState, ProtocolPointTypeEntity } from '../../../Meros.Protocol/Meros.Protocol'
import { AuthClient } from '../../../../Framework/Extensions/Signum.Authorization/AuthClient'
import { DayPlanEntity, RASCIRoleEntity } from '../../Meros.Planning'
import { AutoLine, EntityCombo, EntityLine, TypeContext } from '../../../../Framework/Signum/React/Lines'
import { QueryTokenString, newLite } from '@framework/Reflection'
import { useLocation } from 'react-router'
import { QueryString } from '../../../../Framework/Signum/React/QueryString'
import * as AppContext from '@framework/AppContext'
import { IconProp } from "@fortawesome/fontawesome-svg-core";
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import HtmlViewer from '../../../Meros.Project/Templates/HtmlViewer'
import { Color, Gradient } from '../../../../Framework/Signum/React/Basics/Color'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import ListCommandsPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/ListCommandsPlugin'
import BasicCommandsPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/BasicCommandsPlugin'
import LinksPlugin from '../../../../Framework/Extensions/Signum.HtmlEditor/Plugins/LinksPlugin'
import { ProjectClient } from '../../../Meros.Project/ProjectClient'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import SelectorModal from '../../../../Framework/Signum/React/SelectorModal'
import { DragDropContext, Draggable, Droppable, DroppableProvided, DropResult, DroppableStateSnapshot, DraggableProvided, DraggableStateSnapshot, ResponderProvided } from 'react-beautiful-dnd';
import { ProjectTeamEntity } from '../../Base/Meros.Planning.Base'
import { EventEntity, MilestoneRoadmapMixin, RoadmapEntity, RoadmapTopicEntity } from '../../../Meros.Roadmap/Meros.Roadmap'
import TaskFilter from './TaskFilter'

interface TaskInfo {
  task: Lite<TaskEntity>;
  column?: string;
  labels?: Lite<LabelEntity>[];
  subTasks: number;
  activeSubTasks: number;
}

export default function SprintViewerPage(): React.JSX.Element {
  const params = useParams();
  const projectId = params.projectId!;
  const location = useLocation();

  const forceUpdate = useForceUpdate();

  const [weekNumber, setWeekNumber] = React.useState(1);

  const [model, setModel] = React.useState<SprintFilterModel>(SprintFilterModel.New());
  React.useEffect(() => {
    var m = getSprintModelFromSearch(location.search, projectId);
    if (!m.sprint) {
      Finder.fetchLites({
        queryName: SprintEntity,
        filterOptions: [
          { token: SprintEntity.token(s => s.project.id), value: projectId },
          { token: SprintEntity.token(s => s.startDate), operation: 'LessThanOrEqual', value: DateTime.now().toISODate() },
          { token: SprintEntity.token(s => s.endDate), operation: 'GreaterThanOrEqual', value: DateTime.now().toISODate() },
        ]
      }).then(list => {
        m.sprint = list.firstOrNull();
        setModel(m);
      });
    }
    else {
      setModel(m);
    }
  }, [projectId]);

  var milestones = useAPI(() =>
    Finder.fetchEntities({
      queryName: MilestoneEntity,
      filterOptions: [
        { token: MilestoneEntity.token(m => m.project.id), value: projectId },
      ]
    })
    , [projectId])?.groupBy(m => m.targetDate).toObject(gr => gr.key, gr => gr.elements.length);

  var events = useAPI(() =>
    Finder.fetchEntities({
      queryName: EventEntity,
      filterOptions: [
        { token: EventEntity.token(e => e.project.id), value: projectId },
      ]
    })
    , [projectId])?.groupBy(e => e.date).toObject(gr => gr.key, gr => gr.elements.length);

  var members = useAPI(signal => Finder.fetchEntities({
    queryName: ProjectMemberEntity,
    filterOptions: [
      { token: ProjectMemberEntity.token(s => s.project.id), value: projectId },
      { token: ProjectMemberEntity.token(s => s.deleted), operation: 'DistinctTo', value: true },
      { token: ProjectMemberEntity.token(s => s.entity.onlyForAccess), operation: 'DistinctTo', value: true }
    ]
  }), [projectId]);

  var notes = useAPI(signal => Finder.inDBMany(newLite(ProjectEntity, projectId), {
    importantLinks: ProjectEntity.token(t => t.entity).mixin(ProjectSprintMixin).append(s => s.importantLinks),
    projectValues: ProjectEntity.token(t => t.entity).mixin(ProjectSprintMixin).append(s => s.projectValues),
    projectRules: ProjectEntity.token(t => t.entity).mixin(ProjectSprintMixin).append(s => s.projectRules),
  }), [projectId]);

  var teams = useAPI(signal => Finder.getResultTableTyped({
    queryName: ProjectTeamEntity,
    filterOptions: [{ token: ProjectTeamEntity.token(s => s.project.id), value: projectId }]
  }, {
    team: ProjectTeamEntity.token(t => t.entity),
    user: ProjectTeamEntity.token(t => t.entity.members).element().append(m => m.entity?.user)
  }).then(list => list.groupToObject(t => liteKey(t.user!), t => t.team)), [projectId]);

  var roles = useAPI(signal => Finder.getResultTableTyped({
    queryName: RASCIRoleEntity,
    filterOptions: [{ token: RASCIRoleEntity.token(s => s.project!.id), value: projectId }]
  }, {
    role: RASCIRoleEntity.token(t => t.entity),
    assignedTo: RASCIRoleEntity.token(t => t.entity.assignedTo).element().append(m => m)
  }).then(list => list.filter(r => r.assignedTo != null).groupToObject(t => liteKey(t.assignedTo!), t => t.role)), [projectId]);


  Navigator.useFillToString(model.team);
  Navigator.useFillToString(model.role);
  Navigator.useFillToString(model.member);

  const [sprint, reloadSprint] = useAPIWithReload(signal => model.sprint && Navigator.API.fetch(model.sprint), [model.sprint], { avoidReset: true });

  React.useEffect(() => {
    var sm = getSprintModelFromSearch(location.search, projectId);
    if (
      !is(model.sprint, sm.sprint) ||
      model.task != sm.task ||
      !is(model.member, sm.member) ||
      !is(model.team, sm.team) ||
      !is(model.role, sm.role))
      AppContext.navigate(`/sprint/${projectId}?` + getSearchFromSprintModel(model), { replace: true });
  }, [model.sprint, model.task, model.member, model.team, model.role]);

  var sprintDays = useAPI(signal => model.sprint && Finder.fetchEntities({
    queryName: SprintDayEntity,
    filterOptions: [{ token: SprintDayEntity.token(s => s.sprint), value: model.sprint }]
  }), [model.sprint], { avoidReset: true });

  var absenceDays = useAPI(signal => sprint && Finder.fetchEntities({
    queryName: DayPlanEntity,
    filterOptions: [
      { token: DayPlanEntity.token(dp => dp.user.entity).expression("Projects").any(), value: sprint.project },
      { token: DayPlanEntity.token(dp => dp.date), operation: 'GreaterThanOrEqual', value: sprint.startDate },
      { token: DayPlanEntity.token(dp => dp.date), operation: 'LessThanOrEqual', value: sprint.endDate },
      { token: DayPlanEntity.token(dp => dp.entity).expression("IsAbsence"), value: true }
    ]
  }).then(list => list.groupToObject(l => l.date, l => l.user)), [sprint], { avoidReset: true });

  const [taskDic, reloadTaskDic] = useAPIWithReload(signal => model.sprint && Finder.getResultTableTyped({
    queryName: SprintDayEntity,
    filterOptions: [{ token: SprintDayEntity.token(s => s.sprint), value: model.sprint }]

  }, {
    task: SprintDayEntity.token(s => s.entity.tasks).element().append(t => t),
    column: SprintDayEntity.token(s => s.entity.tasks).element().append(t => t.entity?.column?.name),
    labels: SprintDayEntity.token(s => s.entity.tasks).element().append(t => t.entity!.labels).separatedByComma(),
    subTasks: SprintDayEntity.token(s => s.entity.tasks).element().append(t => t.entity).expression("ChildTasks").count(),
    activeSubTasks: SprintDayEntity.token(s => s.entity.tasks).element().append(t => t.entity).expression("ActiveChildTasks").count(),
  }).then(list => list.filter(t => t.task != null).toObjectDistinct(t => t.task.id?.toString()!, t => softCast<TaskInfo>({
    task: t.task,
    column: t.column,
    labels: (t.labels as unknown as Lite<LabelEntity>[]),
    subTasks: t.subTasks,
    activeSubTasks: t.activeSubTasks,
  }))), [model.sprint], { avoidReset: true });

  if (sprint === undefined || members === undefined || sprintDays === undefined ||
    teams === undefined || roles === undefined || notes === undefined || taskDic === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  var days: DateTime[] = [];
  var startDate = sprint ? DateTime.fromISO(sprint.startDate) : null!;
  var endDate = sprint ? DateTime.fromISO(sprint.endDate) : null!;
  var sprintDuration = sprint ? endDate.diff(startDate, 'week').weeks : 0;
  var userLite = toLite(AuthClient.currentUser());
  var curentUserIsMember = members?.some(m => is(m.user, userLite));
  var weekIsLocked = sprint?.lockedWeeks.singleOrNull(w => w.element.weekNumber == weekNumber);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  if (sprint) {
    for (var i = 0; i < 7; i++) {
      var day = startDate.plus({ week: weekNumber - 1 }).plus({ day: i });
      if (day.weekday < 6)
        days.push(day);
    }
    var weeklyGoalsDay = days.last().plus({ day: 1 });
    days.push(weeklyGoalsDay);
  }

  function saveSprintDay(sd: SprintDayEntity) {
    if (!sd.isNew)
      sprintDays!.remove(sd);
    sd.modified = true;

    Operations.API.executeEntity(sd, SprintDayOperation.Save).then(pack => {
      sprintDays!.push(pack.entity);
      forceUpdate();
    });
  }

  function handleDragEnd(result: DropResult, provided: ResponderProvided) {

    const { source, destination } = result;
    if (!destination)
      return;

    if (source.droppableId == destination.droppableId) {
      if (source.index == destination.index)
        return;
      var ssd = getSprintDayFromDragId(source.droppableId)!;
      var task = ssd.tasks[source.index];
      ssd.tasks.remove(task);
      ssd.tasks.insertAt(destination.index, newMListElement(task.element));
      saveSprintDay(ssd);
    } else {
      var ssd = getSprintDayFromDragId(source.droppableId)!;
      var task = ssd.tasks[source.index];
      ssd.tasks.remove(task);

      var dsd = getSprintDayFromDragId(destination.droppableId);
      if (dsd == null) {
        var params = destination.droppableId.split('#');
        var user = parseLite(params[0]);
        var date = params[1];
        var isWeeklyGoal = params[2] == '1';
        dsd = SprintDayEntity.New({ sprint: toLite(sprint!), user: user as Lite<UserEntity>, date: date, isWeeklyGoal: isWeeklyGoal });
      }
      dsd.tasks.insertAt(destination.index, newMListElement(task.element));
      saveSprintDay(ssd);
      saveSprintDay(dsd);
    }
  }

  function getSprintDayFromDragId(id: string) {
    var params = id.split('#');
    var user = parseLite(params[0]) as Lite<UserEntity>;
    var date = params[1];
    var isWeeklyGoal = params[2] == '1';
    return sprintDays?.singleOrNull(sd => sd.date == date && is(user, sd.user) && sd.isWeeklyGoal == isWeeklyGoal);
  }

  const absenceColor = '#ffb6c130';

  return (
    <div>
      <div className='d-flex mb-2'>
        {showProjectNote(ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.importantLinks), notes!.importantLinks!)}
        {showProjectNote(ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.projectValues), notes!.projectValues!)}
        {showProjectNote(ProjectEntity.mixinNicePropertyName(ProjectSprintMixin, s => s.projectRules), notes!.projectRules!)}
        <ProjectTopic projectId={projectId} field={'Topic'} />
        <ProjectTopic projectId={projectId} field={'Fines'} />
        <button className='btn btn-sm btn-outline-secondary me-2' onClick={e => {
          e.preventDefault();
          MessageModal.show({
            title: SprintMessage.ActionTracker.niceToString(),
            message: <ActionTracker projectId={projectId} />,
            buttons: 'ok',
            style: 'info',
            icon: 'info',
          });
        }
        }>{SprintMessage.ActionTracker.niceToString()}</button >
      </div>
      <div className="row">
        <div className="col-sm-3">
          <EntityCombo ctx={ctx.subCtx(s => s.sprint)} onChange={() => {
            reloadSprint();
            setWeekNumber(1);
          }}
            formGroupHtmlAttributes={{ style: { whiteSpace: 'nowrap' } }}
            findOptions={{
              queryName: SprintEntity,
              orderOptions: [{ token: SprintEntity.token(s => s.number), orderType: 'Descending' }],
              filterOptions: [{ token: SprintEntity.token(s => s.project.id), value: projectId, frozen: true }]
            }} />
        </div>
        <div className="col-sm-2 d-flex mt-4">
          {sprint && <>
            <a className="me-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w - 1); }} style={arrowStyle(weekNumber > 1)}>
              <FontAwesomeIcon icon="circle-arrow-left" />
            </a>
            <h6 className="my-2" style={{ color: "navy" }}><strong>{SprintMessage.Week0.niceToString(weekNumber)}</strong></h6>
            <a className="ms-2" href="#" onClick={e => { e.preventDefault(); setWeekNumber(w => w + 1); }} style={arrowStyle(weekNumber < sprintDuration)}>
              <FontAwesomeIcon icon="circle-arrow-right" />
            </a>
            <a className="ms-4" href="#" style={arrowStyle(true)} onClick={e => {
              e.preventDefault();
              if (weekIsLocked) {
                sprint!.lockedWeeks.remove(weekIsLocked);
              } else {
                sprint!.lockedWeeks.push(newMListElement(SprintWeekEntity.New({ weekNumber: weekNumber })));
              }
              sprint!.modified = true;
              Operations.API.executeEntity(sprint!, SprintOperation.Save).then(p => reloadSprint());
            }} >
              <FontAwesomeIcon icon={weekIsLocked ? "lock" : "lock-open"} color={weekIsLocked ? "black" : "orange"} />
            </a>
            <a className="ms-4" href="#" style={arrowStyle(true)} onClick={e => {
              e.preventDefault();
              MessageModal.show({
                title: '',
                icon: 'info',
                message: <ul>
                  <li>{SprintMessage.WhatResultsDidYouAchieveCompleteYesterday.niceToString()}</li>
                  <li>{SprintMessage.WhatResultsAreYouAchievingToday.niceToString()}</li>
                  <li>{SprintMessage.WhatProblemsAreYouCurrentlyAffectedByOrDoYouSeeInTheFuture.niceToString()}</li>
                  <li>{SprintMessage.HowIsYourMotivationToday.niceToString()}</li>
                </ul>,
                buttons: 'ok'
              });
            }} >
              <FontAwesomeIcon icon="question" color="navy" />
            </a>
          </>}
        </div>
        <div className="col-sm-1">
          <AutoLine ctx={ctx.subCtx(s => s.task)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(s => s.member)} onChange={forceUpdate} findOptions={{ queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(s => s.team)} onChange={forceUpdate} findOptions={{ queryName: ProjectTeamEntity, filterOptions: [{ token: ProjectTeamEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(s => s.role)} onChange={forceUpdate} findOptions={{ queryName: RASCIRoleEntity, filterOptions: [{ token: RASCIRoleEntity.token(s => s.project), value: sprint?.project }] }} />
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        {sprint && <div className={classes("mt-3")} style={{ maxHeight: '80vh', overflow: 'auto' }}>
          <table className="table table-bordered" style={{ tableLayout: 'fixed', wordWrap: 'break-word' }}>
            <thead className="table-primary" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
              <tr >
                <th style={{ width: '13%' }}>{SprintMessage.Person.niceToString()}</th>
                {days.map(wd => <th key={wd.day} style={{ width: '13%' }}>
                  {wd != days.last() ? `${wd.weekdayLong} - ${wd.toLocaleString()}` : SprintMessage.WeeklyTarget.niceToString()}
                </th>)}
              </tr>
              <tr>
                <th style={{ width: '13%' }}>{MilestoneEntity.niceName()} & {EventEntity.niceName()}</th>
                {days.map(wd =>
                  <td key={wd.day + "eventmilestone"}>
                    <div style={{ display: 'flex' }}>
                      <div title={MilestoneEntity.niceName()} style={{ width: '50%', display: "flex" }}>
                        {milestones?.[wd.toISODate()!] && <>
                          <span style={{ padding: "3px 0px" }}>{MilestoneEntity.niceName()[0]}: </span>
                          <span>
                            <SearchValueLine ctx={ctx.subCtx({ formGroupStyle: "None" })} initialValue={milestones[wd.toISODate()!]}
                              findOptions={{
                                queryName: MilestoneEntity,
                                filterOptions: [
                                  { token: MilestoneEntity.token(a => a.project.id), value: projectId, frozen: true },
                                  { token: MilestoneEntity.token(a => a.targetDate), value: wd, frozen: true },
                                ],
                                columnOptionsMode: "ReplaceAll",
                                columnOptions: [
                                  { token: MilestoneEntity.token(e => e.entity.name) },
                                  { token: MilestoneEntity.token(e => e.entity.responsible) },
                                  { token: MilestoneEntity.token(e => e.entity.description) },
                                  { token: MilestoneEntity.token(e => e.entity).mixin(MilestoneRoadmapMixin).append(a => a.roadmapTopic) },
                                  { token: MilestoneEntity.token(e => e.entity.prerequisiteMilestone) },
                                ],
                              }} />
                          </span>
                        </>}
                      </div>
                      <div title={EventEntity.niceName()} style={{ width: '50%', display: "flex" }}>
                        {events?.[wd.toISODate()!] && <>
                          <span style={{ padding: "3px 0px" }}>{EventEntity.niceName()[0]}: </span>
                          <span>
                            <SearchValueLine ctx={ctx.subCtx({ formGroupStyle: "None" })} initialValue={events[wd.toISODate()!]}
                              findOptions={{
                                queryName: EventEntity,
                                filterOptions: [
                                  { token: EventEntity.token(a => a.project.id), value: projectId, frozen: true },
                                  { token: EventEntity.token(a => a.date), value: wd, frozen: true },
                                ],
                                columnOptionsMode: "ReplaceAll",
                                columnOptions: [
                                  { token: EventEntity.token(e => e.entity.name) },
                                  { token: EventEntity.token(e => e.entity.description) },
                                ],
                              }} />
                          </span>
                        </>}
                      </div>
                    </div>
                  </td>
                )}
              </tr>
            </thead>
            <tbody className="table-light">
              {curentUserIsMember && <tr><td style={{ background: 0, border: 0, padding: 2 }}></td></tr>}
              {curentUserIsMember && <tr className='mb-2'>
                <td className="ps-2" >
                  <div className="d-flex flex-column justify-content-center" style={{ minHeight: 100 }}>
                    <div className="d-flex align-items-center"><SmallProfilePhoto user={userLite} className="me-2" /> {getToString(userLite)}</div>
                    {teams?.[liteKey(userLite)] && <small className="ms-5">{getToString(teams?.[liteKey(userLite)].first())}</small>}
                    {roles?.[liteKey(userLite)] && <small className="ms-5">{getToString(roles?.[liteKey(userLite)].first())}</small>}
                  </div>
                </td>
                {days.map(wd => {
                  var isWeeklyGoal = days.last() == wd;
                  var sd = sprintDays?.filter(sd => is(sd.user, userLite) && sd.date == wd.toISODate() && sd.isWeeklyGoal == isWeeklyGoal).singleOrNull();
                  var gd = sprintDays?.filter(sd => is(sd.user, userLite) && sd.date == days.last().toISODate() && sd.isWeeklyGoal).singleOrNull();
                  return <td key={wd.day} style={{ backgroundColor: Boolean(absenceDays && absenceDays[wd.toISODate()!]?.some(u => is(u, userLite))) ? absenceColor : undefined }} >
                    {taskDic && <SprintDay
                      sprintDay={sd}
                      goalsDay={gd}
                      isWeeklyGoal={isWeeklyGoal}
                      project={sprint!.project}
                      locked={weekIsLocked != null}
                      taskDic={taskDic}
                      user={userLite}
                      date={wd}
                      onSaveSprintDay={saveSprintDay}
                      onTaskSelected={tasks => {
                        if (sd == null) {
                          sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: userLite, date: wd.toISODate()!, isWeeklyGoal: isWeeklyGoal });
                        }
                        tasks.forEach(t => sd!.tasks.push(newMListElement(t)));
                        saveSprintDay(sd);
                        reloadTaskDic();
                      }}

                      onMoodSelected={isWeeklyGoal ? undefined : mood => {
                        if (sd?.mood == mood)
                          return;

                        if (sd == null) {
                          sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: userLite, date: wd.toISODate()!, isWeeklyGoal: false });
                        }
                        sd.mood = mood;
                        saveSprintDay(sd);
                      }}
                      onReload={() => reloadTaskDic()}
                    />}
                  </td>
                })}
              </tr>}
              {curentUserIsMember && <tr><td style={{ background: 0, border: 0, padding: 2 }}></td></tr>}
              {members?.orderBy(m => getToString(m.user)).filter(m => !is(m.user, userLite))
                .filter(m => !model?.member ? true : is(m, model.member))
                .filter(m => !model?.team ? true : teams?.[liteKey(m.user)] && is(teams?.[liteKey(m.user)].first(), model.team))
                .filter(m => !model?.role ? true : roles?.[liteKey(m.user)] && is(roles?.[liteKey(m.user)].first(), model.role))
                .filter(m => !model?.task ? true :
                  sprintDays?.some(sd => is(sd.user, m.user) && days.some(d => d.toISODate() == sd.date) &&
                    sd.tasks.some(t => getToString(t.element).toUpperCase().contains(model.task!.toUpperCase()))))
                .map(m => {
                  return <tr key={m.id} >
                    <td className="ps-2" >
                      <div className="d-flex flex-column justify-content-center" style={{ minHeight: 100 }}>
                        <div className="d-flex align-items-center"><SmallProfilePhoto user={m.user} className="me-2" /> {getToString(m.user)}</div>
                        {teams?.[liteKey(m.user)] && <small className="ms-5">{getToString(teams?.[liteKey(m.user)].first())}</small>}
                        {roles?.[liteKey(m.user)] && <small className="ms-5">{getToString(roles?.[liteKey(m.user)].first())}</small>}
                      </div>
                    </td>
                    {days.map(wd => {
                      var isWeeklyGoal = days.last() == wd;
                      var sd = sprintDays?.filter(sd => is(sd.user, m.user) && sd.date == wd.toISODate() && sd.isWeeklyGoal == isWeeklyGoal).singleOrNull();
                      var gd = sprintDays?.filter(sd => is(sd.user, userLite) && sd.date == days.last().toISODate() && sd.isWeeklyGoal).singleOrNull();
                      return <td key={wd.day} style={{ backgroundColor: Boolean(absenceDays && absenceDays[wd.toISODate()!]?.some(u => is(u, m.user))) ? absenceColor : undefined }}>
                        {taskDic && <SprintDay
                          sprintDay={sd}
                          goalsDay={gd}
                          isWeeklyGoal={isWeeklyGoal}
                          project={sprint!.project}
                          locked={weekIsLocked != null}
                          taskDic={taskDic}
                          user={m.user}
                          date={wd}
                          onSaveSprintDay={saveSprintDay}
                          onTaskSelected={tasks => {
                            if (sd == null) {
                              sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: m.user, date: wd.toISODate()!, isWeeklyGoal: isWeeklyGoal });
                            }
                            tasks.forEach(t => sd!.tasks.push(newMListElement(t)));
                            saveSprintDay(sd);
                            reloadTaskDic();
                          }}

                          onMoodSelected={isWeeklyGoal ? undefined : mood => {
                            if (sd?.mood == mood)
                              return;

                            if (sd == null) {
                              sd = SprintDayEntity.New({ sprint: toLite(sprint!), user: m.user, date: wd.toISODate()!, isWeeklyGoal: false });
                            }
                            sd.mood = mood;
                            saveSprintDay(sd);
                          }}
                          onReload={() => reloadTaskDic()}
                        />}
                      </td>
                    })}
                  </tr>
                })}
            </tbody>
          </table>
        </div>}
      </DragDropContext>
    </div>
  );
}

function SprintDay(p: {
  sprintDay: SprintDayEntity | null | undefined,
  goalsDay: SprintDayEntity | null | undefined,
  isWeeklyGoal: boolean,
  project: Lite<ProjectEntity>,
  locked: boolean,
  taskDic: { [key: string]: TaskInfo },
  user: Lite<UserEntity>,
  date: DateTime,
  onSaveSprintDay: (sd: SprintDayEntity) => void,
  onTaskSelected: (task: Lite<TaskEntity>[]) => void,
  onMoodSelected?: (mood: MoodLevel) => void,
  onReload: () => void
}) {
  var sd = p.sprintDay;
  var id = `${liteKey(p.user)}#${p.date.toISODate()}#${p.isWeeklyGoal ? 1 : 0}`;
  return (
    <Droppable droppableId={id}>
      {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
        <div ref={provided.innerRef} {...provided.droppableProps} >
          {p.onMoodSelected && <MoodScale sprintDay={sd} onMoodSelected={p.onMoodSelected} locked={p.locked} />}
          {sd?.tasks.map((t, index) => {
            var ti = p.taskDic[t.element.id!.toString()!];
            return ti && ti.task && <Task key={t.element.id}
              index={index}
              parentKey={id}
              taskInfo={ti}
              sprintDay={sd!}
              locked={p.locked}
              onSave={p.onSaveSprintDay}
              onReload={p.onReload}
            />
          })}
          {provided.placeholder}
          {!p.locked && <div className='d-flex align-items-center'>

            <a className="text-secondary" href="#" onClick={e => {
              e.preventDefault();
              Finder.findMany({
                queryName: TaskEntity,
                includeDefaultFilters: false,
                filterOptions: [
                  {
                    groupOperation: "Or",
                    pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
                    filters: [
                      { token: "Entity.ToString", operation: "Contains" },
                      { token: "Entity.Id", operation: "EqualTo" },
                      { token: TaskEntity.token(a => a.project.entity!.name), operation: "Contains" },
                    ]
                  },

                  { token: TaskEntity.token(t => t.project), value: p.project, frozen: true },
                  { token: TaskEntity.token(t => t.state), value: TaskState.value('Active'), frozen: true },
                  p.sprintDay ? { token: TaskEntity.token(t => t.entity).expression("SprintDays").all(), operation: 'DistinctTo', value: p.sprintDay, frozen: true } : undefined,
                ]
              }, {
                searchControlProps: {
                  showSimpleFilterBuilder: true,
                  simpleFilterBuilder: sfbc => {
                    var model = TaskFilter.extract(sfbc.initialFilterOptions, p.project);
                    if (!model)
                      return undefined;
                    else
                      return <TaskFilter ctx={TypeContext.root(model)} onChange={sfbc.search} scl={sfbc.searchControl!} />
                  }
                }
              }).then(tasks => {
                if (tasks?.length)
                  p.onTaskSelected(tasks as Lite<TaskEntity>[]);
              });
            }}><small>{SprintMessage.SelectTask.niceToString()}</small></a>
            <a className="text-secondary ms-4" href="#" title={SprintMessage.CreateNewTask.niceToString()} onClick={async e => {
              e.preventDefault();
              var newTask = await Constructor.construct(TaskEntity, { project: p.project, assignedTo: p.user });
              if (!newTask)
                return;

              if (p.goalsDay?.tasks?.length) {
                let parent = await SelectorModal.chooseLite(TaskEntity, p.goalsDay.tasks.map(t => t.element), { title: SprintMessage.SelectParentTask.niceToString() });
                if (parent) {
                  newTask.fromTask = parent;
                  newTask.fromTaskRelationship = 'Child';
                }
              }

              var task = await Navigator.view(newTask);
              if (task)
                p.onTaskSelected([toLite(task)]);
            }}><FontAwesomeIcon icon="plus" /></a>
          </div>}
        </div>)}
    </Droppable >
  );
}

function Task(p: { index: number, parentKey: string, taskInfo: TaskInfo, sprintDay: SprintDayEntity, locked: boolean, onSave: (sd: SprintDayEntity) => void, onReload: () => void }) {
  var isWeekly = p.sprintDay.isWeeklyGoal;
  var task = p.taskInfo.task;
  return (
    <Draggable draggableId={p.parentKey + task.id!.toString()} index={p.index} isDragDisabled={p.locked}>
      {(providedDraggable: DraggableProvided, snapshotDraggable: DraggableStateSnapshot) => <div className="m-1 p-1 border bg-white" draggable={!p.locked}
        ref={providedDraggable.innerRef}
        {...providedDraggable.draggableProps}
        {...providedDraggable.dragHandleProps}
      >
        <div className="d-flex" style={{ overflow: 'hidden', textOverflow: 'clip' }}>
          {!p.locked && <a className='me-1' href="#" onClick={e => {
            e.preventDefault();

            var t = p.sprintDay.tasks.single(t => is(t.element, task));
            p.sprintDay.tasks.remove(t);
            p.onSave(p.sprintDay);
          }}><FontAwesomeIcon icon='xmark' color='red' /></a>}
          <small><EntityLink lite={task} onNavigated={() => p.onReload()} /></small>
        </div>
        <div className='d-flex justify-content-between'>
          <small><span className='badge bg-secondary' title={p.taskInfo?.column}>{p.taskInfo?.column?.slice(0, 10)}</span></small>
          {isWeekly && p.taskInfo && p.taskInfo.subTasks > 0 && <small><span className='badge bg-info'>{`${p.taskInfo.subTasks - p.taskInfo.activeSubTasks} / ${p.taskInfo.subTasks}`}</span></small>}
          <div className='d-flex flex-column align-items-end' style={{ minWidth: 50 }}>
            {p.taskInfo?.labels?.map(l => {
              var lm = l.model as LabelLiteModel;
              return <small key={l.id}> <span className='badge' style={{ backgroundColor: lm.color ?? 'gray', color: Color.parse(lm.color || 'gray').opositePole().toString() }} title={lm.name} >{lm.name.slice(0, 10)}</span></small>;
            })}
          </div>
        </div>
      </div>
      }
    </Draggable>
  );
}

function MoodScale(p: { sprintDay?: SprintDayEntity | null, onMoodSelected: (mood: MoodLevel) => void, locked: boolean }) {
  var sd = p.sprintDay;
  var nullColor = '#e8ebeb';

  function renderMood(mood: MoodLevel) {
    var icon: IconProp = mood == 'Great' ? "face-grin" : mood == 'Good' ? "face-smile" : mood == 'SoSo' ? "face-meh" : mood == 'Bad' ? "face-angry" : "face-tired";
    var color = sd == null || sd.mood != mood ? nullColor : sd.mood == 'Great' ? "green" : sd.mood == 'Good' ? "lightgreen" : sd.mood == 'SoSo' ? "gold" : sd.mood == 'Bad' ? "orange" : "red";
    if (p.locked)
      return <div className="me-2"><FontAwesomeIcon size={'2x'} icon={icon} color={color} /></div>;
    return <div className="me-2"> <a href="#" onClick={e => { e.preventDefault(); p.onMoodSelected(mood); }} >
      <FontAwesomeIcon size={'2x'} icon={icon} color={color} /></a></div>;
  }

  return (
    <div className="d-flex">
      {renderMood('Great')}
      {renderMood('Good')}
      {renderMood('SoSo')}
      {renderMood('Bad')}
      {renderMood('Worst')}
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

function getSprintModelFromSearch(search: string, projectId: string): SprintFilterModel {
  var p = QueryString.parse(search);

  var model = SprintFilterModel.New({
    sprint: p.sprint ? parseLite(p.sprint) as Lite<SprintEntity> : undefined,
    member: p.member ? parseLite(p.member) as Lite<ProjectMemberEntity> : undefined,
    team: p.team ? parseLite(p.team) as Lite<ProjectTeamEntity> : undefined,
    role: p.role ? parseLite(p.role) as Lite<RASCIRoleEntity> : undefined,
    task: p.task,
  });

  return model;
}

function getSearchFromSprintModel(model: SprintFilterModel): string {
  return QueryString.stringify({
    sprint: model.sprint && liteKey(model.sprint),
    task: model.task,
    member: model.member && liteKey(model.member),
    team: model.team && liteKey(model.team),
    role: model.role && liteKey(model.role),
  });
}

function showProjectNote(title: string, body: string) {
  return (
    <button className='btn btn-sm btn-outline-secondary me-2' disabled={!body} onClick={e => {
      e.preventDefault();
      MessageModal.show({
        title: title,
        message: <HtmlViewer text={body} />,
        buttons: 'ok',
        style: 'info',
        icon: 'info',
        size: 'md',
      });
    }
    }>{title}</button >
  );
}

function ActionTracker(p: { projectId: string }) {
  const [refreshCount, setRefreshCount] = React.useState(0);

  var taskType = useAPI(() => Navigator.API.fetchEntity(ProtocolPointTypeEntity, 1), []);
  var protocolPoints = useAPI(signal => Finder.fetchEntities({
    queryName: ProtocolPointEntity,
    filterOptions: [
      { token: ProtocolPointEntity.token(pp => pp.project.id), value: p.projectId },
      { token: ProtocolPointEntity.token(pp => pp.entity).expression("Following").count(), value: 0 },
      { token: ProtocolPointEntity.token(pp => pp.type.id), value: 1 },
      { token: ProtocolPointEntity.token(pp => pp.state), value: ProtocolPointState.value('Open') },
    ]
  }), [p.projectId, refreshCount], { avoidReset: true });

  if (protocolPoints === undefined)
    return JavascriptMessage.loading.niceToString();

  var groups = protocolPoints.orderByDescending(pp => pp.priority).groupBy(pp => pp.priority ?? 0);
  const gradient = new Gradient([
    { value: 0, color: Color.parse('#efd1d1') },
    { value: 1, color: Color.parse("red") }
  ]);

  var maxPrio = protocolPoints.max(pp => pp.priority) ?? 1;

  return (
    <div className='d-flex flex-column'>
      <div ><a href="#" style={{ float: 'right' }} onClick={e => {
        e.preventDefault();
        Navigator.view(ProtocolPointEntity.New({ project: newLite(ProjectEntity, p.projectId), type: taskType, state: 'Open' })).then(p => p && setRefreshCount(i => i + 1));
      }}><FontAwesomeIcon icon="plus-circle" /></a></div>

      {groups.map(g => <div className='mb-2' key={g.key} style={{ color: gradient.getColor(g.key / maxPrio).toString() }}><strong >{ProtocolPointEntity.nicePropertyName(pp => pp.priority)}: {g.key}</strong>
        {g.elements.map(pp => <div key={pp.id} className="card m-1 p-1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }} onClick={e => {
          Navigator.view(pp).then(() => setRefreshCount(i => i + 1));

        }} title={ProjectClient.stripHtml(pp.description)}>
          <small >{ProjectClient.stripHtml(pp.description.contains("\n") ? pp.description.before("\n") : pp.description)}</small>
        </div>)}
      </div>)}
    </div>
  );
}

function ProjectTopic(p: { projectId: string, field: 'Topic' | 'Fines' }) {
  const [topic, reloadTopic] = useAPIWithReload(() => Finder.fetchEntities({
    queryName: ProjectTopicEntity,
    filterOptions: [{ token: ProjectTopicEntity.token(s => s.project.id), value: p.projectId }]
  }).then(list => list.singleOrNull() ?? Constructor.construct(ProjectTopicEntity, { project: newLite(ProjectEntity, p.projectId) })), [p.projectId], { avoidReset: true });
  if (topic === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = TypeContext.root(topic).subCtx({ formGroupStyle: 'Basic' });
  var name = p.field == 'Topic' ? ProjectTopicEntity.nicePropertyName(pt => pt.topicStorage) : ProjectTopicEntity.nicePropertyName(pt => pt.fines);
  return (
    <button className='btn btn-sm btn-outline-secondary me-2' onClick={e => {
      e.preventDefault();
      var oldValue = p.field == 'Topic' ? ctx.value.topicStorage : ctx.value.fines;
      MessageModal.show({
        title: name,
        message: <div>
          <label>{name}</label>
          <HtmlEditorLine readOnly={ctx.readOnly} ctx={p.field == 'Topic' ? ctx.subCtx(pt => pt.topicStorage) : ctx.subCtx(pt => pt.fines)} plugins={[
            new ListCommandsPlugin(),
            new BasicCommandsPlugin(),
            new LinksPlugin(),
          ]} />
        </div>,
        buttons: 'ok_cancel',
        style: 'info',
        icon: 'info',
      }).then(btn => {
        if (btn == 'ok') {
          Operations.API.executeEntity(topic, ProjectTopicOperation.Save).then(p => reloadTopic());
        }
        else {
          if (p.field == 'Topic')
            ctx.value.topicStorage = oldValue;
          else
            ctx.value.fines = oldValue;
        }
      });
    }
    }>
      {name}
    </button >
  );
}
