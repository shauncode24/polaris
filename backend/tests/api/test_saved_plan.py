"""A goal's saved plan: read back without the model, ticked off, cleared up."""
import pytest

from app.core import llm
from tests.api.test_evidence import auth
from tests.api.test_resume_rewriting import KUBERNETES
from tests.api.test_study_plan import a_goal, days, plan_for
from tests.llm_stub import model  # noqa: F401 (model is a fixture)


@pytest.fixture(autouse=True)
def api_key(monkeypatch):
    monkeypatch.setattr(llm, "API_KEY", "test-key")


@pytest.fixture
def planned(client, seeded, model):  # noqa: F811
    user, _, goal = a_goal(KUBERNETES)
    model.will(days(("Pods", ["Read", "Build"]), ("Services", ["Write", "Review"])))
    return user, goal, plan_for(client, user, goal)


def saved(client, user, goal):
    response = client.get(f"/goals/{goal}/plan", headers=auth(user.id))
    assert response.status_code == 200, response.text
    return response.json()


def tick(client, user, goal, plan, day, task, done=True):
    return client.put(f"/goals/{goal}/plan/tasks", headers=auth(user.id),
                      json={"plan_id": plan["plan_id"], "day": day, "task": task, "done": done})


def progress(client, user):
    return client.get("/goals", headers=auth(user.id)).json()[0]["status_pct"]


def test_a_goal_without_a_plan_says_so_and_does_not_make_one(client, seeded, model):  # noqa: F811
    user, _, goal = a_goal(KUBERNETES)

    assert saved(client, user, goal) is None
    assert model.requests == []


def test_the_saved_plan_is_the_one_that_was_made(client, planned):
    user, goal, made = planned

    assert saved(client, user, goal) == made


def test_ticks_are_kept_and_counted(client, planned):
    user, goal, plan = planned

    assert tick(client, user, goal, plan, 1, 0).json()["done_tasks"] == [[1, 0]]
    tick(client, user, goal, plan, 2, 1)
    tick(client, user, goal, plan, 2, 1)  # twice is once
    total = sum(len(d["tasks"]) for d in plan["daily_plan"])

    assert saved(client, user, goal)["done_tasks"] == [[1, 0], [2, 1]]
    assert progress(client, user) == round(200 / total, 1)

    tick(client, user, goal, plan, 1, 0, done=False)
    assert saved(client, user, goal)["done_tasks"] == [[2, 1]]


def test_a_task_the_plan_does_not_have_cannot_be_ticked(client, planned):
    user, goal, plan = planned

    assert tick(client, user, goal, plan, 1, 99).status_code == 404
    assert tick(client, user, goal, plan, 99, 0).status_code == 404


def test_a_new_plan_starts_with_nothing_done(client, planned, model):  # noqa: F811
    user, goal, old = planned
    tick(client, user, goal, old, 1, 0)
    model.will(days(("Pods again", ["Read"]), ("Services", ["Write"])))
    plan_for(client, user, goal)

    assert saved(client, user, goal)["done_tasks"] == []
    assert progress(client, user) == 0
    assert tick(client, user, goal, old, 1, 0).status_code == 409  # a page still showing the old plan


def test_a_goal_with_a_plan_can_be_deleted(client, planned):
    user, goal, _ = planned

    assert client.delete(f"/goals/{goal}", headers=auth(user.id)).status_code == 200
    assert client.get("/goals", headers=auth(user.id)).json() == []


def test_a_goals_date_and_priority_can_be_cleared(client, seeded):
    user, _, goal = a_goal(KUBERNETES)
    change = lambda **body: client.patch(f"/goals/{goal}", headers=auth(user.id), json=body).json()  # noqa: E731

    assert change(priority="High")["deadline"] is not None  # left out, so it stays
    cleared = change(deadline=None, priority=None)
    assert (cleared["deadline"], cleared["priority"]) == (None, None)
