import React from 'react';
import { Modal } from 'antd';
import "./ProductRegistrationPage.less";
import ExclamationCircle from '../../../images/ExclamationCircle.svg';
import { NewStyledButton } from '../../shared/styleUtils';

type Props = {
    urn: string;
    visible: boolean;
    onClose: () => void;
    onOkay: () => void;
    datasetAdded: boolean;
    datasetRemoved: boolean;
    packageUpdate: boolean;
    classificationUpdate: boolean;
    updatedVersion?: any;
    previousVersion?: any;
};

export const FinalConfirmationModal = ({
    urn,
    visible,
    onOkay,
    onClose,
    datasetAdded,
    datasetRemoved,
    packageUpdate,
    classificationUpdate,
    updatedVersion,
    previousVersion,
}: Props) => {
    const dataset_added_result: 'YES' | 'NO' = datasetAdded ? 'YES' : 'NO';
    const dataset_removed_result: 'YES' | 'NO' = datasetRemoved ? 'YES' : 'NO';
    const package_update_result: 'YES' | 'NO' = packageUpdate ? 'YES' : 'NO';
    const classification_update_result: 'YES' | 'NO' = classificationUpdate ? 'YES' : 'NO';

    let subImplicationText = '';
    let productImplicationText = '';

    if (datasetAdded) {
        productImplicationText =
            'Changes made will be reviewed, and upon approval, all edits will be reflected on a new version of your data product.';
        subImplicationText =
            'Subscribers will also be notified and given the option to upgrade to the new product version.';
    } else if (packageUpdate) {
        productImplicationText =
            'Changes made will be reviewed, and upon approval, all edits will be reflected on your data product.';
        subImplicationText = 'The edits made to your data product have no impact to active subscriptions.';
        if (datasetRemoved) {
            productImplicationText +=
                ' It is your responsibility to proactively inform your current subscribers regarding the dataset removal.';
            subImplicationText +=
                ' Upon approval of the new product version, subscribers will immediately lose access to removed datasets';
        }
        if (classificationUpdate) {
            subImplicationText +=
                ' A governance review of active subscriptions will be triggered to ensure data usage remains compliant.';
        }
        if (!datasetRemoved && !classificationUpdate) {
            subImplicationText = 'The edits made to your data product have no impact to active subscriptions';
        }
    } else if (datasetRemoved) {
        productImplicationText =
            'Datasets will be removed upon submission of this form. It is your responsibility to proactively inform your current subscribers regarding the dataset removal.';
        subImplicationText =
            'Changes will be reflected on your data product upon submission of this form. Subscribers will immediately lose access to removed datasets';
        if (classificationUpdate) {
            subImplicationText +=
                ' A governance review of active subscriptions will be triggered to ensure data usage remains compliant.';
        }
    } else if (classificationUpdate) {
        productImplicationText = 'Changes will be reflected on your data product upon submission of this form. ';
        subImplicationText =
                ' A governance review of active subscriptions will be triggered to ensure data usage remains compliant.';
    } else {
        productImplicationText = 'Changes will be reflected on your data product upon submission of this form.';
        subImplicationText = 'The edits made to your data product have no impact to active subscriptions.';
    }

    const TableRow = ({ changesCategory, result }) => {
        return (
            <tr>
                <td>
                    <span className="tableTextTh">{changesCategory}</span>
                </td>
                <td>
                    <span className="tableTextTd">{result}</span>
                </td>
            </tr>
        );
    };

    const ImplicationsDetails = ({ implicationsType, result }) => {
        return (
            <div className="implications-box">
                <span className="subscriptionImplicationsHeader">{implicationsType} Implications:</span> <br />
                <span className="subscriptionImplicationsText">{result}</span>
            </div>
        );
    };

    return (
        <>
            <Modal
                title={
                    <div className="final-confirmation-header-block">
                        <img src={ExclamationCircle} alt="content" className="exclamationCircleImg" />
                        <span className="finalConfirmationHeading">Final confirmation</span>
                    </div>
                }
                open={visible}
                onOk={onOkay}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                onCancel={onClose}
                className="finalConfirmationModal"
                footer={null}
            >
                <div className="modal-div">
                    <header className="modalSubHeader">Changes summary:</header>
                    <table className="finalConfirmationModalTable">
                        <TableRow changesCategory="Added Datasets" result={dataset_added_result} />
                        <TableRow changesCategory="Removed Datasets" result={dataset_removed_result} />

                        <TableRow changesCategory="Changed Package" result={package_update_result} />
                        <TableRow changesCategory="Changed Classification" result={classification_update_result} />
                        <TableRow
                            changesCategory="Product Version"
                            result={
                                <span>
                                    {previousVersion != updatedVersion ? 'YES' : 'NO' + ' '}
                                    {previousVersion != updatedVersion ? ` (${updatedVersion})` : ''}
                                </span>
                            }
                        />
                    </table>
                    <footer>
                        <ImplicationsDetails implicationsType="Product" result={productImplicationText} />
                        <ImplicationsDetails implicationsType="Subscription" result={subImplicationText} />
                    </footer>
                    <div
                        style={{
                            display: 'flex',
                            gap: '10px',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            marginTop: '20px',
                        }}
                    >
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={onClose}
                            id='register-product-final-confirmation-cancel'
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={onOkay}
                            id='register-product-final-confirmation-submit'
                        >
                            Submit
                        </NewStyledButton>
                    </div>
                </div>
            </Modal>
        </>
    );
};
