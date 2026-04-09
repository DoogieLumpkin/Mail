document.addEventListener('DOMContentLoaded', function() {

  document.querySelector('#inbox').addEventListener('click', () => load_mailbox('inbox'));
  document.querySelector('#sent').addEventListener('click', () => load_mailbox('sent'));
  document.querySelector('#archived').addEventListener('click', () => load_mailbox('archive'));
  document.querySelector('#compose').addEventListener('click', compose_email);

  load_mailbox('inbox');
});

function compose_email() {

  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';

  document.querySelector('#compose-recipients').value = '';
  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
  
  const form = document.querySelector('#compose-form');
  form.onsubmit = function(event) {
    event.preventDefault();
    
    const recipients = document.querySelector('#compose-recipients').value;
    const subject = document.querySelector('#compose-subject').value;
    const body = document.querySelector('#compose-body').value;
    
    fetch('/emails', {
      method: 'POST',
      body: JSON.stringify({
        recipients: recipients,
        subject: subject,
        body: body
      })
    })
    .then(response => response.json())
    .then(result => {
      console.log(result);
      load_mailbox('sent');
    });
  };
}

function load_mailbox(mailbox) {
  
  document.querySelector('#emails-view').style.display = 'block';
  document.querySelector('#compose-view').style.display = 'none';
  if (document.querySelector('#email-view')) {
    document.querySelector('#email-view').style.display = 'none';
  }

  const container = document.querySelector('#emails-view');
  container.innerHTML = `<h3>${mailbox.charAt(0).toUpperCase() + mailbox.slice(1)}</h3>`;
  
  fetch(`/emails/${mailbox}`)
  .then(response => response.json())
  .then(emails => {
    emails.forEach(email => {
      const div = document.createElement('div');
      div.style.border = '1px solid #ccc';
      div.style.padding = '10px';
      div.style.margin = '5px 0';
      div.style.cursor = 'pointer';
      
      if (email.read) {
        div.style.backgroundColor = '#f0f0f0';
      } else {
        div.style.backgroundColor = '#ffffff';
      }
      
      div.innerHTML = `<strong>${email.sender}</strong> | <strong>${email.subject}</strong> | ${email.timestamp}`;
      
      div.addEventListener('click', () => {
        view_email(email.id, mailbox);
      });
      
      container.appendChild(div);
    });
  });
}

function view_email(email_id, mailbox) {
  fetch(`/emails/${email_id}`)
  .then(response => response.json())
  .then(email => {
    document.querySelector('#emails-view').style.display = 'none';
    document.querySelector('#compose-view').style.display = 'none';
    
    let viewDiv = document.querySelector('#email-view');
    if (!viewDiv) {
      viewDiv = document.createElement('div');
      viewDiv.id = 'email-view';
      document.querySelector('#emails-view').parentNode.appendChild(viewDiv);
    }
    
    viewDiv.style.display = 'block';
    
    fetch(`/emails/${email_id}`, {
      method: 'PUT',
      body: JSON.stringify({
        read: true
      })
    });
    
    let archiveButtonText = 'Archive';
    if (email.archived) {
      archiveButtonText = 'Unarchive';
    }
    
    let showArchiveButton = (mailbox !== 'sent');
    
    let archiveButtonHtml = '';
    if (showArchiveButton) {
      archiveButtonHtml = `<button id="archive-btn" style="margin-top: 10px; margin-left: 5px;">${archiveButtonText}</button>`;
    }
    
    viewDiv.innerHTML = `
      <div style="border: 1px solid #ccc; padding: 15px; margin: 10px 0;">
        <p><strong>From:</strong> ${email.sender}</p>
        <p><strong>To:</strong> ${email.recipients.join(', ')}</p>
        <p><strong>Subject:</strong> ${email.subject}</p>
        <p><strong>Timestamp:</strong> ${email.timestamp}</p>
        <hr>
        <p>${email.body.replace(/\n/g, '<br>')}</p>
        <button id="reply-btn" style="margin-top: 10px;">Reply</button>
        ${archiveButtonHtml}
      </div>
    `;
    
    document.querySelector('#reply-btn').addEventListener('click', () => {
      reply_email(email);
    });
    
    if (showArchiveButton) {
      document.querySelector('#archive-btn').addEventListener('click', () => {
        const newArchivedStatus = !email.archived;
        fetch(`/emails/${email_id}`, {
          method: 'PUT',
          body: JSON.stringify({
            archived: newArchivedStatus
          })
        })
        .then(() => {
          load_mailbox('inbox');
        });
      });
    }
  });
}

function reply_email(email) {
  compose_email();
  
  let newSubject = email.subject;
  if (!newSubject.startsWith('Re: ')) {
    newSubject = 'Re: ' + newSubject;
  }
  
  const replyBody = `\n\nOn ${email.timestamp} ${email.sender} wrote:\n${email.body}`;
  
  document.querySelector('#compose-recipients').value = email.sender;
  document.querySelector('#compose-subject').value = newSubject;
  document.querySelector('#compose-body').value = replyBody;
}
