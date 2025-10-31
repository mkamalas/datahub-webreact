import { EditOutlined } from '@ant-design/icons';
import { StyledTable } from '@src/app/entity/shared/components/styled/StyledTable';
import useEntityRegistry from '@src/app/useEntityRegistry';
import { useBundledSubscriptionContext, useEditedBundledSubscription, useFieldEditor } from '@src/providers/BundledSubscriptionContext';
import { EntityType, SubscriptionStatus } from '@src/types.generated';
import { Button, Checkbox, Divider, Form, List, Row, TableColumnsType, Tag, Tooltip, Typography } from 'antd';
import moment from 'moment';
import { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { NewStyledButton, StyledLink } from '../../shared/styleUtils';
import { DownloadLink } from './DownloadLink';

type ActionReviewProps = {
    urn: string;
    rootTaskGroupUrn: string;
    scenario: string;
    readOnly?: boolean;
    prevTab: () => void;
    handleExitAction: () => void;
    handleFormSubmission: () => any;
};

const SectionHeaderContainer = styled.p`
    font-family: Graphik UHG;
    font-size: 20px;
    font-weight: bold;
    line-height: 28px;
    text-align: left;
    color: rgba(0, 0, 0, 0.85);
    padding-left: 0px !important;
    margin-bottom: 0px !important;
    padding-top: 10px !important;
`;

const CustomFormItemContentContainer = styled.div`
    font-weight: 400;
    font-size: 14px;
    line-height: 16px;
    font-family: 'Enterprise Sans VF';
    color: black;
    margin-bottom: 24px;
`;

const AttestationText = styled.p`
    color: var(--character-title-85, rgba(0, 0, 0, 0.85));
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
    margin-bottom: 0px !important;
    padding-top: 0px !important;
    white-space: normal;
    word-break: break-word;
`;

const AttestationErrorText = styled.p`
    color: var(--Character-danger, #cf1322);
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
`;

type DataProductTableColumnType = {
    key: React.Key;
    dataProductName: any;
    dataProductBriefDescription;
    dataProductLink: any;
    platformInstance: any;
    accessTimeline: any;
};

const bulletPointDataProducts = (products) => {
    return (
        <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
            {products.map((product) => (
                <li key={product.name}>
                    {JSON.parse(product)?.name} {JSON.parse(product)?.productVersion} - {JSON.parse(product)?.platform} - {JSON.parse(product)?.instance}
                </li>
            ))}
        </ul>
    )
}

const displayDataAccessTimeline = (modifiedBundledSubscription) => {
    const startDate = moment(modifiedBundledSubscription.extensionStartDate).format('MM/DD/YYYY');
    const endDate = moment(modifiedBundledSubscription.extensionEndDate).format('MM/DD/YYYY');
    return `${startDate} - ${endDate}`;
};

const ExtensionSpecificSection = () => {
    const { changes, changeTab } = useBundledSubscriptionContext();
     const modifiedBundledSubscription = useEditedBundledSubscription();

    const explanationColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
        },
        {
            title: '',
            key: 'edit',
            width: 3,
            render: () => (
                <>
                    <Button
                        style={{ display: 'flex', margin: 'auto' }}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: '#0066F5', fontSize: '130%' }} />}
                        onClick={() => changeTab('form-items')}
                    />
                </>
            ),
        },
    ];

    const [formQuestion, setFormQuestion] = useState<any>([]);
    useEffect(() => {
        setFormQuestion([
            {
                question: 'Extending Data Products',
                value: 
                (
                    <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
                        {modifiedBundledSubscription?.extensionProducts && bulletPointDataProducts(modifiedBundledSubscription?.extensionProducts)}
                    </ul>
                )
            },
            {
                question: 'Extending access dates',
                value: displayDataAccessTimeline(modifiedBundledSubscription),
            },
            {
                question: 'Extending need',
                value: modifiedBundledSubscription?.extensionExplanation || ''
            },
            {
                question: 'Accomplishments',
                value: modifiedBundledSubscription?.currentProgress || '',
            },
            {
                question: 'Risks',
                value: modifiedBundledSubscription?.additionalTimeRisks  || '',
            },
        ]);
    }, [changes]);

    return (
        <>
            <SectionHeaderContainer>
                Review: Extension Details
                <Divider style={{ marginTop: '4px', maxWidth: '880px' }} className="form-divider-small" />
            </SectionHeaderContainer>
            <CustomFormItemContentContainer>
                <StyledTable
                    columns={explanationColumn}
                    pagination={false}
                    size="large"
                    dataSource={formQuestion}
                    style={{ maxWidth: '880px' }}
                />
            </CustomFormItemContentContainer>
        </>
    );
};
const AdditionSpecificSection = () => {
    const entityRegistry = useEntityRegistry();

    const { changes, changeTab } = useBundledSubscriptionContext();

    const columns = [
        {
            title: 'Data Product',
            dataIndex: 'name',
            width: '20%',
            render: (text, record) => (
                <>
                    <div style={{ display: 'flex', justifyItems: 'center', alignItems: 'center' }}>
                        <Tooltip title={record.productName}>
                            <StyledLink
                                to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.productUrn)}
                                target="_blank"
                                className="hyperlink"
                            >
                                {record?.productName} {record?.version}
                            </StyledLink>
                        </Tooltip>
                    </div>
                </>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: 'Platform Instance',
            key: 'PlatformInstance',
            filtered: false,
            defaultFilteredValue: [],
            render: (record) => (
                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <List
                        size="small"
                        dataSource={record?.modalitiesDisplayName}
                        renderItem={(item) => (
                            <div className="table-list-item">
                                <span>{item}</span>
                            </div>
                        )}
                    />
                </div>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: 'Brief Description',
            dataIndex: 'briefDescription',
            width: '50%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: '',
            key: 'edit',
            width: 3,
            render: () => (
                <>
                    <Button
                        style={{ display: 'flex', margin: 'auto' }}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: 'rgb(0, 102, 245)', fontSize: '130%' }} />}
                        onClick={() => changeTab('form-items')}
                    />
                </>
            ),
            onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
        },
    ];

    const explanationColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
        },
        {
            title: '',
            key: 'edit',
            width: 3,
            render: () => (
                <>
                    <Button
                        style={{ display: 'flex', margin: 'auto' }}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: '#0066F5', fontSize: '130%' }} />}
                        onClick={() => changeTab('form-items')}
                    />
                </>
            ),
            onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
        },
    ];

    const [formQuestion, setFormQuestion] = useState<any>([]);
    useEffect(() => {
        setFormQuestion([
            {
                question: 'New product need',
                value: changes?.needToAddNewProduct || '',
            },
        ]);
    }, [changes]);

    return (
        <>
            <SectionHeaderContainer>
                Review: Addition Details
                <Divider style={{ marginTop: '4px', maxWidth: '880px' }} className="form-divider-small" />
            </SectionHeaderContainer>
            <CustomFormItemContentContainer>
                <StyledTable
                    columns={columns}
                    pagination={false}
                    size="large"
                    dataSource={changes?.additionFormProducts || []}
                />
            </CustomFormItemContentContainer>
        </>
    );
};
const UpgradeSpecificSection = () => {

    const { changes, changeTab } = useBundledSubscriptionContext();
    const modifiedBundledSubscription = useEditedBundledSubscription();

    const explanationColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
        },
        {
            title: '',
            key: 'edit',
            width: 3,
            render: () => (
                <>
                    <Button
                        style={{ display: 'flex', margin: 'auto' }}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: '#0066F5', fontSize: '130%' }} />}
                        onClick={() => changeTab('form-items')}
                    />
                </>
            ),
        },
    ];

    const [formQuestion, setFormQuestion] = useState<any>([]);
    useEffect(() => {
        setFormQuestion([
            {
                question: 'Upgrading Data Products',
                value: 
                    <ul className="bulleted-list" style={{ listStyle: 'disc'}}>
                        {modifiedBundledSubscription?.chosenUpgradeProductVersion && bulletPointDataProducts(modifiedBundledSubscription?.chosenUpgradeProductVersion)}
                    </ul>
            },
            {
                question: 'New version need',
                value: modifiedBundledSubscription?.needToUpgradeProduct || ''
            },
        ]);
    }, [changes]);

    return (
        <>
            <SectionHeaderContainer>
                Review: Upgrade Details
                <Divider style={{ marginTop: '4px', maxWidth: '880px' }} className="form-divider-small" />        
            </SectionHeaderContainer>
            <CustomFormItemContentContainer>
                <StyledTable
                    columns={explanationColumn}
                    pagination={false}
                    size="large"
                    dataSource={formQuestion}
                    style={{ maxWidth: '880px' }}
                />
            </CustomFormItemContentContainer>
            {modifiedBundledSubscription?.extendAccessTimeline?.toString() === 'true' ? (
                <ExtensionSpecificSection />
            ) : (
                <></>
            )}
        </>
    );
};

const ActionReview = (props: ActionReviewProps) => {
    const { scenario, readOnly, rootTaskGroupUrn, handleExitAction, handleFormSubmission, prevTab } = props;
    const { changeTab, rawData, changes } = useBundledSubscriptionContext();
    const modifiedBundledSubscription = useEditedBundledSubscription();

    const entityRegistry = useEntityRegistry();

    const columns: TableColumnsType<DataProductTableColumnType> = [
        {
            title: 'Product Name',
            dataIndex: 'dataProductName',
            render: (text, record: DataProductTableColumnType) => (
                <StyledLink to={record.dataProductLink} target="_blank">
                    <>{text}</>
                </StyledLink>
            ),
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
            width: '20%',
        },
        {
            title: 'Platform Instance',
            dataIndex: 'platformInstance',
            width: '20%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
        {
            title: 'Access Timeline',
            dataIndex: 'accessTimeline',
            width: '20%',
            onCell: () => ({
                style: {
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                },
            }),
        },
    ];

    const attachmentsColumn = [
        {
            title: 'Form Question',
            dataIndex: 'question',
            width: '35%',
            render: (text, record) => (
                <Typography.Text style={{ fontWeight: '600' }}>{record.question}</Typography.Text>
            ),
        },
        {
            title: 'Entered Value',
            dataIndex: 'value',
            width: '55%',
            render: (text, record) => (
                    <Typography.Text >{record.value}</Typography.Text>
            ),
        },
        {
            title: '',
            key: 'edit',
            width: 3,
            render: () => (
                <>
                    <Button
                        style={{ display: 'flex', margin: 'auto' }}
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: '#0066F5', fontSize: '130%' }} />}
                        onClick={() => changeTab('form-items')}
                    />
                </>
            ),
            onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
        },
    ];

    const [data, setData] = useState<any>([]);
    const [attachmentDataSource, setAttachmentDataSource] = useState<any>([]);

    useEffect(() => {

        const tableData = rawData?.info?.associatedSubscriptions
            ?.filter((sub) => sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Active)
            ?.map((result, index) => {
              
            const product = result?.dfSubscriptionMVP?.dataProductModality?.dataProduct;

            const platform =
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.properties?.displayName ||
                result?.dfSubscriptionMVP?.dataProductModality?.platform?.name ||
                '';
            const instance =
                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.instanceId ||
                result?.dfSubscriptionMVP?.dataProductModality?.platformInstance?.properties?.name ||
                '';

            const upgraded = modifiedBundledSubscription?.chosenUpgradeProductVersion.values().find(value =>
                typeof value === 'string' && value.includes(result?.urn)
            );
            const isExtended = modifiedBundledSubscription?.extensionProducts.values().some(value =>
                typeof value === 'string' && value.includes(result?.urn)
            );

            const getUpgradedVersion = (upgraded) => {
                return JSON.parse(upgraded)?.productVersion;
            }

            return {
                key: index,
                dataProductName: (
                    <>
                        {product?.name} {upgraded ? getUpgradedVersion(upgraded) : product?.properties?.productVersion} &nbsp;{' '}
                        {upgraded && (
                            <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Upgrade</Tag>
                        )}
                    </>
                ),
                dataProductLink: entityRegistry.getEntityUrl(EntityType.DataProduct, product?.urn || ''),
                platformInstance: `${platform} - ${instance}`,
                accessTimeline: (
                    <>
                        {isExtended ? displayDataAccessTimeline(modifiedBundledSubscription)
                        : `${moment(result?.dfSubscriptionMVP?.startDate).format('MM/DD/YYYY')} - ${moment(
                        result?.dfSubscriptionMVP?.endDate).format('MM/DD/YYYY')}`}
                        &nbsp;{' '}
                        {isExtended && (
                            <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Extension</Tag>
                        )}                        
                    </>
                ),
            };
        }) as DataProductTableColumnType[];
        
        const startDate = moment().valueOf();
        
        // Find the maximum endDate from associatedSubscriptions
        let endDate = rawData?.info?.associatedSubscriptions?.reduce((maxDate, subscription) => {
            const subscriptionEndDate = moment(subscription?.dfSubscriptionMVP?.endDate).valueOf();
            return subscriptionEndDate > maxDate ? subscriptionEndDate : maxDate;
        }, 0); 

        if (endDate && endDate < startDate) {
                // Add 30 days to the end date
                endDate = moment(startDate).add(30, 'days').valueOf();
            }

        const addedTableData = changes?.additionFormProducts?.flatMap((result: any, index) => {
            return result?.modalitiesDisplayName?.map((modalityDisplayName: string, modalityIndex: number) => ({
                key: `${index+tableData.length+1}-${modalityIndex}`, // Unique key for each record
                dataProductName: (
                    <>
                        {result?.productName} {result?.version} &nbsp;{' '}
                        <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Addition</Tag>
                    </>
                ),
                dataProductLink: entityRegistry.getEntityUrl(EntityType.DataProduct, result?.productUrn || ''),
                platformInstance: modalityDisplayName,
                accessTimeline: `${moment(startDate).format('MM/DD/YYYY')} - ${moment(endDate).format('MM/DD/YYYY')}`,
            }));
        }) as DataProductTableColumnType[];

        const finalData = addedTableData ? addedTableData.concat(tableData) : tableData;


        setData(finalData);

        setAttachmentDataSource([
            {
                question: 'Attachments',
                value: (
                    <>
                        {modifiedBundledSubscription?.attachments?.map((attachment, _index) => (
                            <List.Item>
                                <DownloadLink key={attachment?.id} record={attachment} />
                            </List.Item>
                        ))}
                    </>
                ),
            },
        ]);
    }, [rawData, changes]);

    const attestations: string[] = [
        'I attest the viewers in my Access Group will only use the Data Product for the purposes described in this request and any adjustments to such use will require an additional review through the HCP access approval process. Viewers of my Access Group will purge or destroy any copy(ies) of the Data Product, including derivations thereof, at the subscription end date. I further attest that I will not enable access or secondary use of the Data Product outside the viewers within my access group. I understand that any unapproved use of this subscription will be subject to company discipline consistent with applicable policies.',
        'I am authorized to incur chargebacks to my application resource group and GL related to this data product subscription.',
    ];
    const totalAttestations = attestations.length;

    const [attestedCount, setAttestedCount] = useState(0);
    const [isAttested, setIsAttested] = useState(false);
    const [attestationError, setAttestationError] = useState<any>('');
    const editors = {
        isFormAttested: useFieldEditor('isFormAttested'),
    };

    useEffect(() => {
        setIsAttested(attestedCount === totalAttestations);
        editors.isFormAttested.updateField(attestedCount === totalAttestations);
        attestedCount === totalAttestations && setAttestationError('');
    }, [attestedCount, totalAttestations]);

    const handleCheckboxChange = (checked) => {
        setAttestedCount((prevCount) => (checked ? prevCount + 1 : prevCount - 1));        
    };

    return (
        <div>
            <div>
                <SectionHeaderContainer>
                    Review: Subscription Changes
                    <Divider style={{ marginTop: '4px' }} />
                </SectionHeaderContainer>
                <CustomFormItemContentContainer>
                    <StyledTable columns={columns} pagination={false} size="large" dataSource={data} />
                </CustomFormItemContentContainer>

                {scenario === 'Extension' && <ExtensionSpecificSection />}
                {scenario === 'Upgrade' && <UpgradeSpecificSection />}
                {scenario === 'Addition' && <AdditionSpecificSection />}

                <SectionHeaderContainer>
                    Review: Attachments
                    <Divider style={{ marginTop: '4px', maxWidth: '880px' }} className="form-divider-small" />
                </SectionHeaderContainer>
                <CustomFormItemContentContainer>
                    <StyledTable
                        columns={attachmentsColumn}
                        pagination={false}
                        size="large"
                        dataSource={attachmentDataSource}
                        style={{ maxWidth: '880px' }}
                    />
                </CustomFormItemContentContainer>

                <SectionHeaderContainer>
                    Data Owner attestation
                    <Divider style={{ marginTop: '4px', maxWidth: '880px' }} className="form-divider-small" />
                </SectionHeaderContainer>
                <CustomFormItemContentContainer>
                    <Row
                        style={{
                            boxShadow: '0px 1px 3px 0px rgba(0, 0, 0, 0.25)',
                            borderBottom: '1px solid #D9D9D9',
                            width: '880px',
                            marginRight: '30px',
                            padding: '16px 16px 0px 16px',
                        }}
                    >
                        {attestations.map((attestation, index) => (
                            <Form.Item key={index} name={`attestation-${index}`} style={{ maxWidth: '880px' }}>
                                <Checkbox
                                    onChange={(value) => {
                                        handleCheckboxChange(value?.target?.checked);
                                    }}
                                >
                                    <AttestationText dangerouslySetInnerHTML={{ __html: attestation }} />
                                </Checkbox>
                            </Form.Item>
                        ))}
                        {attestationError && <AttestationErrorText>{attestationError}</AttestationErrorText>}
                    </Row>
                </CustomFormItemContentContainer>
            </div>
            <div className="form-review action-buttons" style={{ gap: '10px' }}>
                <NewStyledButton isPrimary={false} baseColor="#0066F5" onClick={prevTab}>
                    Back
                </NewStyledButton>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    onClick={() => {
                        handleFormSubmission();
                        if (!isAttested) {
                            setAttestationError('All attestations are required');
                            return;
                        } else {
                            setAttestationError('');
                        }
                    }}
                >
                    Submit
                </NewStyledButton>
            </div>
        </div>
    );
};

export default ActionReview;
