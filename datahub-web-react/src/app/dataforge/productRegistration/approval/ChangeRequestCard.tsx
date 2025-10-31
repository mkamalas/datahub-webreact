import { Comment, CommentProps, Row, Button, Input, Form, message, List, Tag, Tooltip, Collapse } from 'antd';
import React, { useState, useContext } from 'react';
import moment from 'moment';
import { useParams } from 'react-router';
import caretUp from '../../../../images/CaretUp.svg';
import caretDown from '../../../../images/CaretDown.svg';
import {
    AuditStamp,
    Comment as CommentType,
    CorpUser,
    ProductStatus,
    RequestStatus,
    SubscriptionStatus,
    TaskStatus,
} from '../../../../types.generated';
import { useChangeRequestUpdateMutation } from '../../../../graphql/mutations.generated';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import RequestInfoContext, { formInputRules, useFieldEditor } from './ApprovalContext';
import { toCommentDateFormat, toTitleCaseChangeCase } from '../../shared';
import { CustomAvatar } from '../../../shared/avatar';
import DataProductContext from '../ProductContext';
import DataUsageRightsContext from '../../dataUsageRights/DataUsageRightsContext';

interface CustomAccordianTitleProps {
    name: string;
    summary: string;
    taskStatus: string;
    requestUrn: string;
    owner: CorpUser;
    ownerRole: string;
    created: AuditStamp;
    comments: CommentType[] | undefined;
}

type NewAddCommentProps = {
    closeForm: () => void;
    requestUrn: string;
};

export const NewAddCommentForm = ({ closeForm, requestUrn }: NewAddCommentProps) => {
    const editors = {
        commentText: useFieldEditor('commentText', requestUrn),
    };
    const [form] = Form.useForm();
    const user = useGetAuthenticatedUser();
    const [changeRequestUpdate] = useChangeRequestUpdateMutation();
    const displayName = user?.corpUser?.info?.displayName || user?.corpUser?.info?.fullName || user?.corpUser?.username;
    const { urn } = useParams<{ urn: string }>();
    const isProductUrn = urn.includes('dataProduct') || false;
    const { raw: dpData, approvalProperties: dpApprovalProperties } = useContext(DataProductContext);
    const { raw: subData, approvalProperties: subApprovalProperties } = useContext(DataUsageRightsContext);

    const role = dpApprovalProperties?.ApproverRole || '';
    const subrole = subApprovalProperties?.ApproverRole || '';
    const { original, changes, clearChanges, refetch: tasksRefetch } = useContext(RequestInfoContext);
    const { urn: productUrn } = useContext(DataProductContext);
    const { urn: subUrn, refetch: subRefetch } = useContext(DataUsageRightsContext);

    // for adding child comments
    const submitRequest = async (values) => {
        try {
            if (!user?.corpUser.urn) {
                message.error('You must be logged in!');
                return;
            }
            const updateUrn = requestUrn === 'new' ? 'new' : requestUrn;

            await changeRequestUpdate({
                refetchQueries: isProductUrn ? ['dataProduct'] : ['dfSubscription'],
                variables: {
                    urn: updateUrn,
                    associatedUrn: isProductUrn ? productUrn : subUrn,
                    commentText: values.commentText || '',
                    actorRole: values.actorRole || '',
                },
            });
            message.destroy();
            message.success({ content: 'Updated!', duration: 2 });
            tasksRefetch()?.then(() => {
                clearChanges(requestUrn);
                closeForm();
            });
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    const onSubmit = async (values) => {
        try {
            await form.validateFields();
            submitRequest({
                ...values,
            });
        } catch (errorInfo: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${errorInfo.errorFields[0].errors}`, duration: 2 });
        }
    };
    let className = 'approverRole';
    if (isProductUrn ? role.length > 40 : subrole.length > 40) {
        className = 'approverRole-expamd';
    }
    return (
        <div className="comment-form">
            <Form
                form={form}
                layout="vertical"
                fields={[{ name: 'commentText', value: editors.commentText.current }]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        editors[name as string].updateField(value);
                    });
                }}
            >
                <Form.Item name="commentText" rules={formInputRules.commentText}>
                    <Row className="comment" style={{ rowGap: '9px' }}>
                        {' '}
                        {<CustomAvatar name={displayName} useDefaultAvatar={false} />}{' '}
                        <span style={{ margin: '8px' }} className="authorName">
                            {displayName}
                        </span>
                        <Tag style={{ margin: '4px' }} className={className}>
                            <Tooltip placement="topLeft" title={isProductUrn ? role : subrole}>
                                {isProductUrn ? role : subrole}
                            </Tooltip>
                        </Tag>{' '}
                        <span style={{ margin: '7px' }} className="dateTime">
                            {toCommentDateFormat(moment.now())}
                        </span>
                        <Input.TextArea size="large" className="comment-input-text" />
                    </Row>
                </Form.Item>
                <Form.Item wrapperCol={{ span: 24 }}>
                    <Row className="comment-form-btns">
                        <Button
                            className="comment-cancel"
                            onClick={() => {
                                clearChanges(requestUrn);
                                closeForm();
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            onClick={() => {
                                onSubmit({
                                    ...original.get(requestUrn),
                                    ...changes.get(requestUrn),
                                    actorRole: isProductUrn ? role : subrole,
                                });
                            }}
                        >
                            Submit
                        </Button>
                    </Row>
                </Form.Item>
            </Form>
        </div>
    );
};

export const ChangeRequestCard = ({
    name,
    summary,
    taskStatus,
    requestUrn,
    comments,
    owner,
    ownerRole,
    created,
}: CustomAccordianTitleProps) => {
    const [formVisibility, setformVisibility] = useState(false);
    const user = useGetAuthenticatedUser();
    const [changeRequestUpdate] = useChangeRequestUpdateMutation();
    const { original, changes, clearChanges, refetch: tasksRefetch  } = useContext(RequestInfoContext);
    const { urn } = useParams<{ urn: string }>();
    const isProductUrn = urn.includes('dataProduct') || false;
    const { urn: productUrn } = useContext(DataProductContext);
    const { refetch: subRefetch, urn: subUrn } = useContext(DataUsageRightsContext);
    
    // For taskStatus update control
    const submitRequest = async (values) => {
        try {
            if (!user?.corpUser.urn) {
                message.error('You must be logged in!');
                return;
            }
            await changeRequestUpdate({
                refetchQueries: isProductUrn ? ['dataProduct'] : ['dfSubscription'],
                variables: {
                    urn: requestUrn,
                    associatedUrn: isProductUrn ? productUrn : subUrn,
                    requestStatus: taskStatus === 'PENDING' ? TaskStatus.Completed : TaskStatus.Pending,
                    requestDetails: summary,
                    requestSubject: name,
                    actorRole: values.actorRole,
                },
            });
            message.destroy();
            message.success({ content: 'Updated!', duration: 2 });
            tasksRefetch()?.then(() => clearChanges(requestUrn));
            
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
        }
    };

    const onSubmit = async (values) => {
        submitRequest({
            ...values,
        });
    };

    const locale = {
        emptyText: ' ',
    };

    const CommentList = ({ commentsVar }: { commentsVar: CommentProps[] | undefined }) => (
        <List
            locale={locale}
            dataSource={commentsVar}
            itemLayout="horizontal"
            renderItem={(item) => (
                <li>
                    <Comment
                        author={item?.author}
                        content={item.content}
                        datetime={item.datetime}
                        avatar={item.avatar}
                    />
                </li>
            )}
        />
    );
    const { raw: dpData, approvalProperties: dpApprovalProperties } = useContext(DataProductContext);
    const { raw: subData, approvalProperties: subApprovalProperties } = useContext(DataUsageRightsContext);
    const role = dpApprovalProperties?.ApproverRole || '';
    const subrole = subApprovalProperties?.ApproverRole || '';
    const productStatus = dpData?.properties?.productStatus;
    const subscriptionStatus = subData?.dfSubscriptionMVP?.status;
    const { Panel } = Collapse;

    return (
        <div className="change-request-card">
            <div className="collapse-control">
                <Row>
                    <div className="card-title-bar" />
                    <div className="expand-ctrl-div">
                        <Collapse
                            expandIconPosition="right"
                            expandIcon={({ isActive }) =>
                                isActive ? (
                                    <img src={caretUp} alt="caret up" height="20px" width="11.77px" />
                                ) : (
                                    <img src={caretDown} alt="caret down" height="20px" width="11.77px" />
                                )
                            }
                        >
                            <Panel
                                header={
                                    <p className="request-name">
                                        <Row>{name}</Row>
                                    </p>
                                }
                                key="accordian"
                                extra={
                                    <div className={taskStatus === 'PENDING' ? 'pendingStyle' : 'resolvedStyle'}>
                                        {toTitleCaseChangeCase(taskStatus)}
                                    </div>
                                }
                            >
                                <Row className="summary-comment">
                                    <Row className="comment" style={{ rowGap: '9px' }}>
                                        {
                                            <CustomAvatar
                                                name={owner?.info?.displayName || ''}
                                                useDefaultAvatar={false}
                                            />
                                        }{' '}
                                        <span style={{ margin: '8px' }} className="authorName">
                                            {owner?.info?.displayName}
                                        </span>
                                        <Tag
                                            style={{ margin: '4px' }}
                                            className={ownerRole?.length > 40 ? 'approverRole-expand' : 'approverRole'}
                                        >
                                            <Tooltip placement="topLeft" title={ownerRole}>
                                                {ownerRole}
                                            </Tooltip> 
                                        </Tag>{' '}
                                        <span style={{ margin: '7px' }} className="dateTime">
                                            {toCommentDateFormat(created)}
                                        </span>
                                        <span style={{ margin: '8px' }} className="summary-text-expanded">
                                            {summary}
                                        </span>
                                    </Row>
                                    <CommentList
                                        commentsVar={comments?.map((comment) => {
                                            const nameVar =
                                                comment?.createdBy?.info?.displayName ||
                                                comment?.createdBy?.info?.fullName ||
                                                comment?.createdBy?.username ||
                                                '';
                                            const roleVar = comment?.creatorRole || '';
                                            return {
                                                avatar: <CustomAvatar name={nameVar} useDefaultAvatar={false} />,
                                                author: (
                                                    <div>
                                                        <span className="authorName"> {nameVar} </span>
                                                        <span style={{ marginLeft: '5px' }}>
                                                            <Tag
                                                                className={
                                                                    roleVar.length > 40
                                                                        ? 'approverRole-expand'
                                                                        : 'approverRole'
                                                                }
                                                            >
                                                                <Tooltip placement="topLeft" title={roleVar}>
                                                                    {roleVar}
                                                                </Tooltip>
                                                            </Tag>
                                                        </span>
                                                        <span className="dateTime">
                                                            {toCommentDateFormat(comment?.created?.time)}
                                                        </span>
                                                    </div>
                                                ),
                                                content: comment?.commentText,
                                            };
                                        })}
                                    />
                                    <div>
                                        {formVisibility && (
                                            <NewAddCommentForm
                                                requestUrn={requestUrn}
                                                closeForm={() => setformVisibility(false)}
                                            />
                                        )}
                                    </div>
                                </Row>
                                <Row className="status-operation">
                                    <Button
                                        hidden={
                                            isProductUrn
                                                ? taskStatus === RequestStatus.Resolved || !role
                                                : taskStatus === RequestStatus.Resolved || !subrole
                                        }
                                        disabled={
                                            isProductUrn
                                                ? productStatus === ProductStatus.Denied
                                                : subscriptionStatus === SubscriptionStatus.ApprovalDenied
                                        }
                                        onClick={() => {
                                            setformVisibility(true);
                                        }}
                                        className="comment-btn"
                                    >
                                        Add comment
                                    </Button>
                                    <Button
                                        className={
                                            taskStatus === RequestStatus.Pending ? 'pendingButton' : 'resolvedButton'
                                        }
                                        hidden={isProductUrn ? !role : !subrole}
                                        disabled={
                                            isProductUrn
                                                ? productStatus === ProductStatus.Published ||
                                                  productStatus === ProductStatus.Denied
                                                : subscriptionStatus === SubscriptionStatus.Active ||
                                                  subscriptionStatus === SubscriptionStatus.ApprovalDenied
                                        }
                                        onClick={() => {
                                            onSubmit({
                                                ...original.get(requestUrn),
                                                ...changes.get(requestUrn),
                                                actorRole: isProductUrn ? role : subrole,
                                            });
                                        }}
                                    >
                                        Mark {taskStatus === 'PENDING' ? 'Completed' : 'Pending'}
                                    </Button>
                                </Row>
                            </Panel>
                        </Collapse>
                    </div>
                </Row>
            </div>
        </div>
    );
};
