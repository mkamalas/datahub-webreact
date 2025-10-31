import { MessageOutlined } from '@ant-design/icons';
import { Avatar, Col, Collapse, Form, Input, List, Radio, RadioChangeEvent, Row, Tag, Tooltip, message } from 'antd';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { useChangeRequestUpdateMutation } from '../../../../../graphql/mutations.generated';
import { useGetSearchResultsForMultipleQuery} from '../../../../../graphql/search.generated';
import {
    ApprovalStatus,
    AuditStamp,
    Comment as CommentType,
    CorpUser,
    DataAsset,
    DataAssetStatus,
    EntityType,
    RequestStatus,
    SortOrder,
    TaskStatus,
    TaskType,
} from '../../../../../types.generated';
import { useEntityContext } from '../../../../entity/shared/EntityContext';
import getAvatarColor from '../../../../shared/avatar/getAvatarColor';
import { NewStyledButton } from '../../../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../../../useGetAuthenticatedUser';
import { findTaskGroup, toCommentDateFormat } from '../../../shared';

const Container = styled.div`
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 25px;
    align-self: stretch;
`;

const ChangeRequestStatus = styled(Tag)<{ borderColor: string }>`
    display: flex;
    width: 80px;
    padding: 1px 8px;
    justify-content: center;
    align-items: center;
    gap: 3px;
    border-radius: 2px !important;
    ${(props) => `border: 1px solid ${props.borderColor} !important;`}
`;

const CommentContainer = styled.div`
    display: flex;
    flex-direction: column;
    padding-left: 40px;
    & > :first-child {
        padding-top: 18px;
    }
    & > :last-child {
        padding-bottom: 12px;
    }
`;

const NewReqContainer = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
`;

const NewCommentContainer = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    padding-left: 40px;
`;

const CommentButtonContainer = styled.div`
    display: flex;
    justify-content: end;
    width: 100%;
    gap: 16px;
`;

const ButtonHeader = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 1000px;
`;

const RadioGroup = styled(Radio.Group)`
    display: flex;
    align-items: center;
    gap: 16px;
    height: 100%;
    justify-content: center;
`;

const RadioButton = styled(Radio)`
    height: 100%;
`;

const RadioLabel = styled.span`
    font-size: 16px;
`;

const { Panel } = Collapse;

interface RequestItem {
    taskUrn: string;
    subject: string;
    details: string;
    status: RequestStatus;
    owner: CorpUser;
    comments: CommentType[] | undefined;
    created: AuditStamp;
    ownerRole: string;
}

interface Props {
    properties?: any;
}

const ChangeRequests = ({ properties }: Props) => {
    const { entityData } = useEntityContext();
    const [isCDOApprover, setIsCDOApprover] = useState(false);
    const urn = (entityData as DataAsset)?.urn;
    const isPendingApproval =
        (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.PendingApproval || false;

    const isDataAssetApprovedByUser =
        (entityData as DataAsset)?.approvalProperties?.ApprovalStatus === ApprovalStatus.Approved || false;

    const readOnly = !isPendingApproval || isDataAssetApprovedByUser;

    useEffect(() => {
        if (entityData && (entityData as DataAsset)?.approvalProperties?.ApproverRole?.includes('CDO Approvers')) {
            setIsCDOApprover(true);
        }
    }, [entityData]);

    const taskGroups = (entityData as any)?.taskGroups;
    const latestTG = findTaskGroup(taskGroups, null);

    const resolvedPill = () => (
        <ChangeRequestStatus
            borderColor="#95DE64"
            color="green"
            onClick={(event) => {
                // Prevent the collapse from being triggered
                event.stopPropagation();
            }}
        >
            Resolved
        </ChangeRequestStatus>
    );

    const pendingPill = () => (
        <ChangeRequestStatus
            borderColor="#FFC069"
            color="orange"
            onClick={(event) => {
                // Prevent the collapse from being triggered
                event.stopPropagation();
            }}
        >
            Pending
        </ChangeRequestStatus>
    );

    const submitNewReq = () => {
        properties?.setHideSubmitButton(true);
    };

    const [requests, setRequests] = useState<RequestItem[]>([]);

    const {
        loading,
        data,
        error,
        refetch: refetchRequests,
    } = useGetSearchResultsForMultipleQuery({
        variables: {
            input: {
                types: [EntityType.Task],
                query: '',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'parentUrn',
                                values: [urn || ''],
                            },
                            {
                                field: 'type',
                                values: [TaskType.AssetRequest],
                            },
                            {
                                field: 'rootTaskGroupUrn',
                                values: [latestTG?.urn || ''],
                            },
                        ],
                    },
                ],
                start: 0,
                count: 100,
                sortInput: {
                    sortCriterion: {
                        sortOrder: SortOrder.Descending,
                        field: 'creationTimestamp',
                    },
                },
            },
        },
        skip: !urn || !latestTG,
    });

    useEffect(() => {
        if (data && !loading && !error) {
            const newchangeRequestArray: RequestItem[] = [];
            data?.searchAcrossEntities?.searchResults?.forEach((task) => {
                // @ts-ignore
                const { comments, urn: taskUrn, info } = task?.entity;
                const { requestors, details, subject, taskStatus, creationTimestamp } = info;
                const reqItem: RequestItem = {
                    taskUrn,
                    subject,
                    details,
                    status: taskStatus,
                    owner: requestors[0].user,
                    comments: comments?.comments,
                    created: creationTimestamp,
                    ownerRole: requestors[0].requestorRole,
                };
                newchangeRequestArray.push(reqItem);
            });
            setRequests(newchangeRequestArray);
        }
    }, [data]);

    const user = useGetAuthenticatedUser();

    const onChange = (e: RadioChangeEvent) => {
        setViewMode(e.target.value);
    };

    const [viewMode, setViewMode] = useState<string>('all-req');

    function filterChangeRequests(filteredArray: RequestItem) {
        if (viewMode === 'my-req') return filteredArray?.owner?.urn === user?.corpUser?.urn;
        if (viewMode === 'pending-req') return filteredArray?.status === RequestStatus.Pending;
        if (viewMode === 'completed-req') return (filteredArray?.status as any) === TaskStatus.Completed;
        return filteredArray;
    }

    return (
        <Container>
            <ButtonHeader>
                <RadioGroup defaultValue="all-req" onChange={onChange}>
                    <RadioButton value="all-req">
                        <RadioLabel>All Requests</RadioLabel>
                    </RadioButton>
                    {isCDOApprover && (
                        <RadioButton value="my-req">
                            <RadioLabel>My Requests</RadioLabel>
                        </RadioButton>
                    )}
                    {!isCDOApprover && (
                        <RadioButton value="pending-req">
                            <RadioLabel>Pending Requests</RadioLabel>
                        </RadioButton>
                    )}
                    {!isCDOApprover && (
                        <RadioButton value="completed-req">
                            <RadioLabel>Completed Requests</RadioLabel>
                        </RadioButton>
                    )}
                </RadioGroup>
                {isCDOApprover && !readOnly && (
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066f5"
                        icon={<MessageOutlined />}
                        onClick={() => {
                            submitNewReq();
                        }}
                        hidden={properties?.hideSubmitButton}
                        id="data-asset-approval-new-request-submit"
                    >
                        Submit New Request
                    </NewStyledButton>
                )}
            </ButtonHeader>
            {properties?.hideSubmitButton && !readOnly && (
                <div style={{ border: '1px solid #D9D9D9', borderRadius: '8px', padding: '16px', width: '1000px' }}>
                    <NewRequestForm
                        setHideSubmitButton={properties?.setHideSubmitButton}
                        refetchRequests={refetchRequests}
                        newReqFormData={properties?.newReqFormData}
                        setNewReqFormData={properties?.setNewReqFormData}
                    />
                </div>
            )}
            {requests?.filter(filterChangeRequests)?.length > 0 && (
                <Collapse style={{ width: '1000px', borderRadius: '8px', borderColor: '#D9D9D9' }}>
                    {requests?.filter(filterChangeRequests)?.map((req) => (
                        <Panel
                            header={req.subject}
                            key={req.taskUrn}
                            extra={req.status === RequestStatus.Pending ? pendingPill() : resolvedPill()}
                        >
                            <RequestContent task={req} refetchRequests={refetchRequests} readOnly={readOnly} />
                        </Panel>
                    ))}
                </Collapse>
            )}
        </Container>
    );
};

export default ChangeRequests;

const CommentList = ({ commentsVar }: { commentsVar: any }) => (
    <List
        locale={{
            emptyText: ' ',
        }}
        dataSource={commentsVar}
        itemLayout="horizontal"
        renderItem={(item: any) => (
            <CommentContainer>
                <Row className="comment" style={{ rowGap: '9px' }}>
                    <Avatar style={{ backgroundColor: getAvatarColor(item.name[0] || ''), color: 'white' }}>
                        {item.name[0] || ''}
                    </Avatar>
                    <span style={{ margin: '8px' }} className="authorName">
                        {item.name}
                    </span>
                    <Tag className={item.role?.length > 40 ? 'approverRole-expand' : 'approverRole'}>
                        <Tooltip placement="topLeft" title={item.role}>
                            {item.role}
                        </Tooltip>
                    </Tag>
                    <span className="dateTime" style={{ margin: '7px' }}>
                        {toCommentDateFormat(item.created)}
                    </span>
                </Row>
                <div style={{ paddingLeft: '40px' }}>{item.summary}</div>
            </CommentContainer>
        )}
    />
);

const RequestContent = ({
    task,
    refetchRequests,
    readOnly,
}: {
    task: RequestItem;
    refetchRequests: Function;
    readOnly: boolean;
}) => {
    const { taskUrn, status, subject, details, owner, ownerRole, created, comments } = task;
    const user = useGetAuthenticatedUser();
    const { entityData, refetch } = useEntityContext();
    const [hideAddCommentForm, setHideAddCommentForm] = useState<boolean>(true);
    const [changeRequestUpdate] = useChangeRequestUpdateMutation();
    const addComment = () => {
        setHideAddCommentForm(false);
    };

    const submitRequest = async () => {
        try {
            if (!user?.corpUser?.urn) {
                message.error('You must be logged in!');
                return;
            }
            await changeRequestUpdate({
                refetchQueries: ['dataAsset'],
                variables: {
                    urn: taskUrn,
                    associatedUrn: entityData?.urn || '',
                    requestStatus: status === RequestStatus.Pending ? TaskStatus.Completed : TaskStatus.Pending,
                    requestDetails: details,
                    requestSubject: subject,
                    actorRole: ownerRole,
                },
            });
            message.destroy();
            message.success({ content: 'Updated!', duration: 2 });
            setTimeout(() => {
                refetchRequests();
                refetch();
            }, 2000);
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    return (
        <Col className="summary-comment" key={taskUrn}>
            <Row className="comment" style={{ rowGap: '9px' }}>
                <Avatar
                    style={{ backgroundColor: getAvatarColor(owner?.info?.displayName?.[0] || ''), color: 'white' }}
                >
                    {owner?.info?.displayName?.[0] || ''}
                </Avatar>
                <span style={{ margin: '8px' }} className="authorName">
                    {owner?.info?.displayName}
                </span>
                <Tag className={ownerRole?.length > 40 ? 'approverRole-expand' : 'approverRole'}>
                    <Tooltip placement="topLeft" title={ownerRole}>
                        {ownerRole}
                    </Tooltip>
                </Tag>
                <span className="dateTime" style={{ margin: '7px' }}>
                    {toCommentDateFormat(created)}
                </span>
            </Row>
            <div style={{ paddingLeft: '40px', paddingTop: '8px' }}>{details}</div>
            <CommentList
                commentsVar={comments?.map((comment) => {
                    const nameVar =
                        comment?.createdBy?.info?.displayName ||
                        comment?.createdBy?.info?.fullName ||
                        comment?.createdBy?.username ||
                        '';
                    const roleVar = comment?.creatorRole || '';
                    return {
                        name: nameVar,
                        role: roleVar,
                        created: comment?.created?.time,
                        summary: comment?.commentText,
                    };
                })}
            />
            {!readOnly && (
                <>
                    {hideAddCommentForm ? (
                        <CommentButtonContainer>
                            <NewStyledButton
                                hidden={(status as any) === TaskStatus.Completed}
                                isPrimary={false}
                                baseColor="#0066f5"
                                onClick={() => {
                                    addComment();
                                }}
                                id='data-asset-approval-add-comment'
                            >
                                Add comment
                            </NewStyledButton>
                            <NewStyledButton
                                isPrimary={status === RequestStatus.Pending}
                                baseColor="#0066f5"
                                onClick={() => {
                                    submitRequest();
                                }}
                                id={`data-asset-approval-mark-status${  status}` === RequestStatus.Pending ? 'resolved' : 'pending'}
                            >
                                Mark {status === RequestStatus.Pending ? 'Resolved' : 'Pending'}
                            </NewStyledButton>
                        </CommentButtonContainer>
                    ) : (
                        <>
                            <NewCommentForm
                                setHideAddCommentForm={setHideAddCommentForm}
                                refetchRequests={refetchRequests}
                                task={task}
                            />
                        </>
                    )}
                </>
            )}
        </Col>
    );
};

const NewRequestForm = ({ setHideSubmitButton, refetchRequests, newReqFormData, setNewReqFormData }) => {
    const user = useGetAuthenticatedUser();
    const { entityData } = useEntityContext();

    const displayName =
        user?.corpUser?.info?.displayName || user?.corpUser?.info?.fullName || user?.corpUser?.username || '';

    const [changeRequestUpdate] = useChangeRequestUpdateMutation();

    const taskGroups = (entityData as any)?.taskGroups;
    const role = (entityData as any)?.approvalProperties?.ApproverRole;

    const submitRequest = async () => {
        if (!newReqFormData.subject || !newReqFormData.details) {
            message.error('Please fill all the fields!');
            return;
        }
        try {
            if (!user?.corpUser?.urn) {
                message.error('You must be logged in!');
                return;
            }
            if (taskGroups?.relationships && taskGroups?.relationships?.length > 0) {
                const latestTG = findTaskGroup(taskGroups, null);
                await changeRequestUpdate({
                    variables: {
                        urn: 'new',
                        associatedUrn: entityData?.urn || '',
                        rootTaskGroupUrn: latestTG?.urn,
                        requestDetails: newReqFormData.details || '',
                        requestSubject: newReqFormData.subject || '',
                        actorRole: role || '',
                    },
                });
                setHideSubmitButton(false);
                message.destroy();
                message.success({ content: 'New Request Created!', duration: 2 });
                setTimeout(() => refetchRequests(), 2000);
            }
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    return (
        <NewReqContainer>
            <Form layout="vertical" style={{ width: '100%' }}>
                <Row className="comment" style={{ rowGap: '9px' }}>
                    <Avatar style={{ backgroundColor: getAvatarColor(displayName[0] || ''), color: 'white' }}>
                        {displayName[0] || ''}
                    </Avatar>
                    <span style={{ margin: '8px' }} className="authorName">
                        {displayName}
                    </span>
                    <Tag className={role?.length > 40 ? 'approverRole-expand' : 'approverRole'}>
                        <Tooltip placement="topLeft" title={role}>
                            {role}
                        </Tooltip>
                    </Tag>
                    <span className="dateTime" style={{ margin: '7px' }}>
                        {toCommentDateFormat(moment.now())}
                    </span>
                </Row>
                <CommentContainer>
                    <Form.Item label="Request Subject" name="requestSubject" wrapperCol={{ span: 13 }}>
                        <Input
                            size="large"
                            style={{ border: '1px solid #000000' }}
                            placeholder="Type here"
                            defaultValue={newReqFormData?.subject}
                            onChange={(e) => {
                                setNewReqFormData({ ...newReqFormData, subject: e?.target?.value });
                            }}
                        />
                    </Form.Item>
                    <Form.Item label="Request Details" name="requestDetails">
                        <Input.TextArea
                            size="large"
                            rows={4}
                            className="form-input-text"
                            style={{ border: '1px solid #000000' }}
                            placeholder="Type here"
                            defaultValue={newReqFormData?.subject}
                            onChange={(e) => {
                                setNewReqFormData({ ...newReqFormData, details: e?.target?.value });
                            }}
                        />
                    </Form.Item>
                    <CommentButtonContainer>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066f5"
                            onClick={() => {
                                setHideSubmitButton(false);
                                setNewReqFormData({ subject: '', details: '' });
                            }}
                            id='data-asset-approval-new-request-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066f5"
                            onClick={() => {
                                submitRequest();
                                setNewReqFormData({ subject: '', details: '' });
                            }}
                            id='data-asset-approval-new-request-submit'
                        >
                            Submit
                        </NewStyledButton>
                    </CommentButtonContainer>
                </CommentContainer>
            </Form>
        </NewReqContainer>
    );
};

const NewCommentForm = ({ setHideAddCommentForm, refetchRequests, task }) => {
    const { taskUrn } = task;
    const { entityData } = useEntityContext();
    const user = useGetAuthenticatedUser();
    const displayName =
        user?.corpUser?.info?.displayName || user?.corpUser?.info?.fullName || user?.corpUser?.username || '';
    const role = (entityData as any)?.approvalProperties?.ApproverRole;

    const [changeRequestUpdate] = useChangeRequestUpdateMutation();
    const [commentContent, setCommentContent] = useState<string>('');

    const submitRequest = async () => {
        try {
            if (!commentContent) {
                message.error('Please fill all the fields!');
                return;
            }
            if (!user?.corpUser?.urn) {
                message.error('You must be logged in!');
                return;
            }
            await changeRequestUpdate({
                refetchQueries: ['dataAsset'],
                variables: {
                    urn: taskUrn,
                    associatedUrn: entityData?.urn || '',
                    commentText: commentContent,
                    actorRole: role,
                },
            });
            message.destroy();
            message.success({ content: 'Updated!', duration: 2 });
            setTimeout(() => refetchRequests(), 2000);
            setHideAddCommentForm(true);
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };
    return (
        <NewCommentContainer>
            <Form layout="vertical" style={{ width: '100%' }}>
                <Row className="comment" style={{ rowGap: '9px' }}>
                    <Avatar style={{ backgroundColor: getAvatarColor(displayName[0] || ''), color: 'white' }}>
                        {displayName[0] || ''}
                    </Avatar>
                    <span style={{ margin: '8px' }} className="authorName">
                        {displayName}
                    </span>
                    <Tag className={role?.length > 40 ? 'approverRole-expand' : 'approverRole'}>
                        <Tooltip placement="topLeft" title={role}>
                            {role}
                        </Tooltip>
                    </Tag>
                    <span className="dateTime" style={{ margin: '7px' }}>
                        {toCommentDateFormat(moment.now())}
                    </span>
                </Row>
                <CommentContainer>
                    <Form.Item name="comment-text">
                        <Input.TextArea
                            size="large"
                            style={{ border: '1px solid #000000' }}
                            placeholder="Type here"
                            rows={4}
                            onChange={(e) => {
                                setCommentContent(e?.target?.value);
                            }}
                        />
                    </Form.Item>
                    <CommentButtonContainer>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066f5"
                            onClick={() => setHideAddCommentForm(true)}
                            id='data-asset-approval-new-comment-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066f5"
                            onClick={() => {
                                submitRequest();
                            }}
                            id='data-asset-approval-new-comment-submit'
                        >
                            Submit
                        </NewStyledButton>
                    </CommentButtonContainer>
                </CommentContainer>
            </Form>
        </NewCommentContainer>
    );
};
